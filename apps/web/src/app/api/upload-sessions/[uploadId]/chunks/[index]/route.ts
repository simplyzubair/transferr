import { Readable } from "node:stream";
import { prisma } from "@nas/database";
import { apiCodes, permissions } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { saveChunk } from "@/lib/upload-temp";

export async function PUT(
  request: Request,
  context: { params: Promise<{ uploadId: string; index: string }> }
) {
  try {
    const { user, response } = await requireApiUser(permissions.uploadFiles);
    if (response) return response;

    const { uploadId, index: indexValue } = await context.params;
    const index = Number(indexValue);
    if (!Number.isInteger(index) || index < 0) {
      return fail({ code: apiCodes.badRequest, message: "Chunk index is invalid." }, 400);
    }

    const session = await prisma.uploadSession.findUnique({ where: { uploadId } });
    if (!session || session.createdById !== user.id) {
      return fail({ code: apiCodes.notFound, message: "Upload session was not found." }, 404);
    }
    if (session.status === "COMPLETE" || session.status === "ABORTED") {
      return fail({ code: apiCodes.conflict, message: "This upload session is no longer accepting chunks." }, 409);
    }
    if (index >= session.totalChunks) {
      return fail({ code: apiCodes.badRequest, message: "Chunk index exceeds this upload session." }, 400);
    }
    if (!request.body) {
      return fail({ code: apiCodes.badRequest, message: "Chunk body is missing." }, 400);
    }

    const saved = await saveChunk(uploadId, index, Readable.fromWeb(request.body as unknown as Parameters<typeof Readable.fromWeb>[0]));
    await prisma.chunkUpload.upsert({
      where: { uploadSessionId_index: { uploadSessionId: session.id, index } },
      update: { size: saved.size, storagePath: saved.path, receivedAt: new Date() },
      create: {
        uploadSessionId: session.id,
        index,
        size: saved.size,
        storagePath: saved.path
      }
    });

    const receivedChunks = await prisma.chunkUpload.count({ where: { uploadSessionId: session.id } });
    await prisma.uploadSession.update({
      where: { id: session.id },
      data: {
        status: "UPLOADING",
        receivedChunks
      }
    });

    return ok({ uploadId, index, receivedChunks, totalChunks: session.totalChunks });
  } catch (error) {
    return unexpected(error);
  }
}
