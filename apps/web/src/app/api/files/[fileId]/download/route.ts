import { prisma } from "@nas/database";
import { apiCodes, permissions } from "@nas/shared";
import { fail, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { attachmentHeaders, nodeStreamResponse } from "@/lib/http";
import { getStorageForFile } from "@/lib/storage";
import { writeAudit } from "@/lib/audit";

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { user, response } = await requireApiUser(permissions.downloadFiles);
    if (response) return response;

    const { fileId } = await context.params;
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: { storageProvider: true }
    });
    if (!file) {
      return fail({ code: apiCodes.notFound, message: "File was not found." }, 404);
    }

    if (user.role?.slug !== "admin" && file.uploaderId !== user.id && file.workspaceId) {
      const member = await prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId: file.workspaceId, userId: user.id } }
      });
      if (!member) {
        return fail({ code: apiCodes.forbidden, message: "You do not have access to this file." }, 403);
      }
    }

    const adapter = await getStorageForFile(file);
    const stream = await adapter.getFileStream(file.storagePath);
    await prisma.downloadEvent.create({ data: { fileId: file.id, userId: user.id } });
    await writeAudit({ actorId: user.id, action: "file.download", entity: "File", entityId: file.id });

    return nodeStreamResponse(stream, {
      headers: attachmentHeaders(file.name, file.type)
    });
  } catch (error) {
    return unexpected(error);
  }
}
