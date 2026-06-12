import { prisma } from "@nas/database";
import { apiCodes, createUploadSessionSchema, permissions } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { secureToken } from "@/lib/tokens";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const { user, response } = await requireApiUser(permissions.uploadFiles);
    if (response) return response;

    const parsed = createUploadSessionSchema.safeParse(await request.json());
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "Upload details are not valid.", details: parsed.error.flatten() }, 400);
    }

    const size = BigInt(parsed.data.size);
    if (user.quotaBytes && user.usedBytes + size > user.quotaBytes) {
      return fail({ code: apiCodes.quotaExceeded, message: "This upload exceeds your storage quota." }, 409);
    }

    if (parsed.data.workspaceId) {
      const workspace = await prisma.workspace.findUnique({
        where: { id: parsed.data.workspaceId },
        include: { members: { where: { userId: user.id } } }
      });
      if (!workspace || (workspace.members.length === 0 && user.role?.slug !== "admin")) {
        return fail({ code: apiCodes.forbidden, message: "You do not have access to this workspace." }, 403);
      }
      if (workspace.quotaBytes && workspace.usedBytes + size > workspace.quotaBytes) {
        return fail({ code: apiCodes.quotaExceeded, message: "This upload exceeds the workspace quota." }, 409);
      }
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
        workspaceId: parsed.data.workspaceId,
        folderId: parsed.data.folderId,
        destinationType: parsed.data.destinationType,
        destinationId: parsed.data.destinationId,
        createdById: user.id
      }
    });

    await writeAudit({ actorId: user.id, action: "upload_session.create", entity: "UploadSession", entityId: session.id });
    return ok({
      uploadId: session.uploadId,
      chunkSize: session.chunkSize,
      totalChunks: session.totalChunks
    });
  } catch (error) {
    return unexpected(error);
  }
}
