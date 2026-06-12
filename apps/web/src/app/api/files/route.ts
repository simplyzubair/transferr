import { prisma } from "@nas/database";
import { permissions } from "@nas/shared";
import { ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";

export async function GET() {
  try {
    const { user, response } = await requireApiUser(permissions.viewFiles);
    if (response) return response;

    const workspaceIds = await prisma.workspaceMember.findMany({
      where: { userId: user.id },
      select: { workspaceId: true }
    });

    const where =
      user.role?.slug === "admin"
        ? {}
        : {
            OR: [
              { uploaderId: user.id },
              { workspaceId: { in: workspaceIds.map((item) => item.workspaceId) } }
            ]
          };

    const files = await prisma.file.findMany({
      where,
      include: {
        uploader: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true, slug: true } },
        previewAssets: true
      },
      orderBy: { createdAt: "desc" },
      take: 200
    });

    return ok({ files });
  } catch (error) {
    return unexpected(error);
  }
}
