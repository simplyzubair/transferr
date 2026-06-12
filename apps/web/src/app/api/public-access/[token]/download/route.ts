import { prisma } from "@nas/database";
import { apiCodes } from "@nas/shared";
import { fail, unexpected } from "@/lib/api-response";
import { attachmentHeaders, nodeStreamResponse, requestIp } from "@/lib/http";
import { getStorageForFile } from "@/lib/storage";
import { fileScopeWhere, getPublicAccessGrant, publicAccessUnavailable, validatePublicAccessGrant } from "@/lib/public-access";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const grant = await getPublicAccessGrant(token);
    const unavailable = publicAccessUnavailable(grant);
    if (unavailable) return unavailable;
    if (!grant) return fail({ code: apiCodes.notFound, message: "This access link does not exist." }, 404);
    if (!grant.allowDownload) return fail({ code: apiCodes.forbidden, message: "Downloads are not enabled for this access link." }, 403);

    const secretError = await validatePublicAccessGrant(grant, request);
    if (secretError) return secretError;

    const fileId = new URL(request.url).searchParams.get("fileId");
    if (!fileId) return fail({ code: apiCodes.badRequest, message: "Choose a file to download." }, 400);

    const file = await prisma.file.findFirst({
      where: { id: fileId, ...fileScopeWhere(grant) },
      include: { storageProvider: true }
    });
    if (!file) return fail({ code: apiCodes.notFound, message: "File was not found for this access link." }, 404);

    await prisma.downloadEvent.create({
      data: {
        fileId: file.id,
        ipAddress: requestIp(request),
        userAgent: request.headers.get("user-agent")
      }
    });

    const adapter = await getStorageForFile(file);
    const stream = await adapter.getFileStream(file.storagePath);
    return nodeStreamResponse(stream, { headers: attachmentHeaders(file.name, file.type) });
  } catch (error) {
    return unexpected(error);
  }
}
