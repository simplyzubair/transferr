import { prisma } from "@nas/database";
import { fail, ok, unexpected } from "@/lib/api-response";
import { getPublicAccessGrant, publicAccessUnavailable, setPublicAccessCookie, validatePublicAccessGrant } from "@/lib/public-access";
import { apiCodes } from "@nas/shared";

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

    const secretError = await validatePublicAccessGrant(grant, request);
    if (secretError) return secretError;
    await setPublicAccessCookie(token, grant.id);

    await prisma.publicAccessGrant.update({
      where: { id: grant.id },
      data: { lastAccessedAt: new Date() }
    });

    return ok({
      grant: {
        id: grant.id,
        name: grant.name,
        allowUpload: grant.allowUpload,
        allowDownload: grant.allowDownload,
        workspace: grant.workspace,
        folder: grant.folder,
        expiresAt: grant.expiresAt
      }
    });
  } catch (error) {
    return unexpected(error);
  }
}
