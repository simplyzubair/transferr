import { createReadStream } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@nas/database";
import { apiCodes } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { getPublicAccessGrant, publicAccessUnavailable, validatePublicAccessGrant } from "@/lib/public-access";
import { uploadTempRoot } from "@/lib/env";
import { cleanupUpload, combineChunks } from "@/lib/upload-temp";
import { createOrVersionFile, internalPathForUpload } from "@/lib/file-records";
import { getDefaultStorage } from "@/lib/storage";
import { enqueuePreview } from "@/lib/queue";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string; uploadId: string }> }
) {
  try {
    const { token, uploadId } = await context.params;
    const grant = await getPublicAccessGrant(token);
    const unavailable = publicAccessUnavailable(grant);
    if (unavailable) return unavailable;
    if (!grant) return fail({ code: apiCodes.notFound, message: "This access link does not exist." }, 404);
    if (!grant.allowUpload) return fail({ code: apiCodes.forbidden, message: "Uploads are not enabled for this access link." }, 403);

    const secretError = await validatePublicAccessGrant(grant, request);
    if (secretError) return secretError;

    const session = await prisma.uploadSession.findUnique({ where: { uploadId }, include: { chunks: true } });
    if (!session || session.destinationType !== "public-access" || session.destinationId !== grant.id) {
      return fail({ code: apiCodes.notFound, message: "Upload session was not found." }, 404);
    }
    if (session.chunks.length !== session.totalChunks) {
      return fail({ code: apiCodes.uploadIncomplete, message: "Not all upload chunks have arrived yet." }, 409);
    }

    const completePath = path.resolve(uploadTempRoot(), `${uploadId}.complete`);
    await combineChunks(uploadId, session.totalChunks, completePath);

    const { provider, adapter } = await getDefaultStorage();
    const storagePath = internalPathForUpload(adapter, {
      fileName: session.fileName,
      workspaceId: grant.workspaceId,
      folderId: grant.folderId,
      uploadedBy: grant.id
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
      workspaceId: grant.workspaceId,
      folderId: grant.folderId,
      uploadSessionId: session.id,
      duplicateBehavior: session.duplicateBehavior
    });

    await prisma.$transaction([
      prisma.uploadSession.update({
        where: { id: session.id },
        data: { status: "COMPLETE", completedAt: new Date(), receivedChunks: session.totalChunks }
      }),
      ...(grant.workspaceId
        ? [prisma.workspace.update({ where: { id: grant.workspaceId }, data: { usedBytes: { increment: session.size } } })]
        : []),
      prisma.guestUpload.create({
        data: {
          accessGrantId: grant.id,
          fileId: file.id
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
    await cleanupUpload(uploadId);
    await rm(completePath, { force: true });
    return ok({ file });
  } catch (error) {
    return unexpected(error);
  }
}
