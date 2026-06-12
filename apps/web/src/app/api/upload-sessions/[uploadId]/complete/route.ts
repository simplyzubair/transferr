import { createReadStream } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@nas/database";
import { apiCodes, permissions } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { uploadTempRoot } from "@/lib/env";
import { cleanupUpload, combineChunks } from "@/lib/upload-temp";
import { createOrVersionFile, internalPathForUpload } from "@/lib/file-records";
import { getDefaultStorage } from "@/lib/storage";
import { enqueuePreview } from "@/lib/queue";
import { writeAudit } from "@/lib/audit";

export async function POST(
  _request: Request,
  context: { params: Promise<{ uploadId: string }> }
) {
  try {
    const { user, response } = await requireApiUser(permissions.uploadFiles);
    if (response) return response;

    const { uploadId } = await context.params;
    const session = await prisma.uploadSession.findUnique({
      where: { uploadId },
      include: { chunks: true }
    });

    if (!session || session.createdById !== user.id) {
      return fail({ code: apiCodes.notFound, message: "Upload session was not found." }, 404);
    }
    if (session.status === "COMPLETE") {
      return fail({ code: apiCodes.conflict, message: "This upload is already complete." }, 409);
    }
    if (session.chunks.length !== session.totalChunks) {
      return fail({ code: apiCodes.uploadIncomplete, message: "Not all upload chunks have arrived yet." }, 409);
    }

    const completePath = path.resolve(uploadTempRoot(), `${uploadId}.complete`);
    await combineChunks(uploadId, session.totalChunks, completePath);

    const { provider, adapter } = await getDefaultStorage();
    const storagePath = internalPathForUpload(adapter, {
      fileName: session.fileName,
      workspaceId: session.workspaceId,
      folderId: session.folderId,
      uploadedBy: user.id
    });

    await adapter.putFile({
      path: storagePath,
      stream: createReadStream(completePath),
      contentType: session.contentType,
      size: Number(session.size)
    });

    const file = await createOrVersionFile({
      fileName: session.fileName,
      contentType: session.contentType,
      size: session.size,
      checksum: session.checksum,
      storagePath,
      storageProviderId: provider?.id,
      uploaderId: user.id,
      workspaceId: session.workspaceId,
      folderId: session.folderId,
      uploadSessionId: session.id,
      duplicateBehavior: session.duplicateBehavior
    });

    await prisma.$transaction([
      prisma.uploadSession.update({
        where: { id: session.id },
        data: { status: "COMPLETE", completedAt: new Date(), receivedChunks: session.totalChunks }
      }),
      prisma.user.update({ where: { id: user.id }, data: { usedBytes: { increment: session.size } } }),
      ...(session.workspaceId
        ? [prisma.workspace.update({ where: { id: session.workspaceId }, data: { usedBytes: { increment: session.size } } })]
        : []),
      prisma.notification.create({
        data: {
          userId: user.id,
          type: "UPLOAD_COMPLETED",
          title: "Upload completed",
          body: session.fileName
        }
      }),
      prisma.previewAsset.create({
        data: {
          fileId: file.id,
          storageProviderId: provider?.id,
          kind: "thumbnail",
          status: "PENDING"
        }
      })
    ]);

    await enqueuePreview(file.id).catch(() => undefined);
    await writeAudit({ actorId: user.id, action: "file.upload_complete", entity: "File", entityId: file.id });
    await cleanupUpload(uploadId);
    await rm(completePath, { force: true });

    return ok({ file });
  } catch (error) {
    return unexpected(error);
  }
}
