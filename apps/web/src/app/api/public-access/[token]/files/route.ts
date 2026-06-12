import { prisma } from "@nas/database";
import { apiCodes } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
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

    const files = await prisma.file.findMany({
      where: fileScopeWhere(grant),
      select: {
        id: true,
        name: true,
        type: true,
        size: true,
        createdAt: true,
        modifiedAt: true,
        workspace: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 200
    });

    return ok({ files });
  } catch (error) {
    return unexpected(error);
  }
}
