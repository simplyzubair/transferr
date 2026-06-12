import { prisma } from "@nas/database";
import { apiCodes, createUploadSessionSchema } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { getPublicAccessGrant, publicAccessUnavailable, validatePublicAccessGrant } from "@/lib/public-access";
import { secureToken } from "@/lib/tokens";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const grant = await getPublicAccessGrant(token);
    const unavailable = publicAccessUnavailable(grant);
    if (unavailable) return unavailable;
    if (!grant) return fail({ code: apiCodes.notFound, message: "This access link does not exist." }, 404);
    if (!grant.allowUpload) return fail({ code: apiCodes.forbidden, message: "Uploads are not enabled for this access link." }, 403);

    const secretError = await validatePublicAccessGrant(grant, request);
    if (secretError) return secretError;

    const parsed = createUploadSessionSchema.safeParse(await request.json());
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "Upload details are not valid.", details: parsed.error.flatten() }, 400);
    }

    const size = BigInt(parsed.data.size);
    if (grant.maxUploadBytes && size > grant.maxUploadBytes) {
      return fail({ code: apiCodes.quotaExceeded, message: "This file is larger than the access link allows." }, 409);
    }
    if (grant.workspace?.quotaBytes && grant.workspace.usedBytes + size > grant.workspace.quotaBytes) {
      return fail({ code: apiCodes.quotaExceeded, message: "This upload exceeds the workspace quota." }, 409);
    }

    const uploadId = secureToken(18);
    const totalChunks = Math.ceil(parsed.data.size / parsed.data.chunkSize);
    const session = await prisma.uploadSession.create({
      data: {
        uploadId,
        fileName: parsed.data.fileName,
        contentType: parsed.data.contentType,
        size,
        chunkSize: parsed.data.chunkSize,
        totalChunks,
        checksum: parsed.data.checksum,
        duplicateBehavior: parsed.data.duplicateBehavior,
        workspaceId: grant.workspaceId,
        folderId: grant.folderId,
        destinationType: "public-access",
        destinationId: grant.id
      }
    });

    return ok({ uploadId: session.uploadId, chunkSize: session.chunkSize, totalChunks: session.totalChunks });
  } catch (error) {
    return unexpected(error);
  }
}
