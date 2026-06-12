import { prisma } from "@nas/database";
import { fail, ok, unexpected } from "@/lib/api-response";
import { apiCodes } from "@nas/shared";
import { getShareLinkForToken, shareLinkUnavailable, validateShareSecret } from "@/lib/share-access";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const link = await getShareLinkForToken(token);
    const unavailable = shareLinkUnavailable(link);
    if (unavailable) return unavailable;
    if (!link) return fail({ code: apiCodes.notFound, message: "This link does not exist." }, 404);

    if (link.security !== "PUBLIC") {
      const secretError = await validateShareSecret(link, request);
      if (secretError) {
        return ok({
          locked: true,
          security: link.security,
          transfer: {
            title: link.transfer.title,
            message: link.transfer.message,
            expiresAt: link.expiresAt ?? link.transfer.expiresAt
          }
        });
      }
    }

    await prisma.$transaction([
      prisma.shareLink.update({
        where: { id: link.id },
        data: { viewCount: { increment: 1 }, lastAccessedAt: new Date() }
      }),
      prisma.transfer.update({
        where: { id: link.transferId },
        data: { viewCount: { increment: 1 }, lastAccessedAt: new Date() }
      })
    ]);

    return ok({
      locked: false,
      security: link.security,
      transfer: link.transfer,
      downloadUrl: `/api/share-links/${token}/download`
    });
  } catch (error) {
    return unexpected(error);
  }
}
