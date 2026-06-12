import path from "node:path";
import { prisma } from "@nas/database";
import type { StorageAdapter } from "@nas/storage";

export function fileExtension(fileName: string) {
  const extension = path.extname(fileName).replace(".", "").toLowerCase();
  return extension || null;
}

export async function createOrVersionFile(input: {
  fileName: string;
  contentType: string;
  size: bigint;
  checksum?: string | null;
  storagePath: string;
  storageProviderId?: string | null;
  uploaderId?: string | null;
  workspaceId?: string | null;
  folderId?: string | null;
  uploadSessionId?: string | null;
  duplicateBehavior: string;
}) {
  const existing =
    input.duplicateBehavior === "keep-both"
      ? null
      : await prisma.file.findFirst({
          where: {
            name: input.fileName,
            workspaceId: input.workspaceId ?? null,
            folderId: input.folderId ?? null
          },
          include: { versions: true }
        });

  if (existing) {
    const nextVersion = existing.versions.length + 1;
    const version = await prisma.fileVersion.create({
      data: {
        fileId: existing.id,
        version: nextVersion,
        size: input.size,
        storagePath: input.storagePath,
        checksum: input.checksum,
        createdById: input.uploaderId
      }
    });

    return prisma.file.update({
      where: { id: existing.id },
      data: {
        type: input.contentType,
        extension: fileExtension(input.fileName),
        size: input.size,
        storagePath: input.storagePath,
        checksum: input.checksum,
        storageProviderId: input.storageProviderId,
        currentVersionId: version.id,
        modifiedAt: new Date(),
        uploadSessionId: input.uploadSessionId
      }
    });
  }

  const file = await prisma.file.create({
    data: {
      name: input.fileName,
      type: input.contentType,
      extension: fileExtension(input.fileName),
      size: input.size,
      storagePath: input.storagePath,
      checksum: input.checksum,
      storageProviderId: input.storageProviderId,
      uploaderId: input.uploaderId,
      workspaceId: input.workspaceId,
      folderId: input.folderId,
      uploadSessionId: input.uploadSessionId
    }
  });

  const version = await prisma.fileVersion.create({
    data: {
      fileId: file.id,
      version: 1,
      size: input.size,
      storagePath: input.storagePath,
      checksum: input.checksum,
      createdById: input.uploaderId
    }
  });

  return prisma.file.update({
    where: { id: file.id },
    data: { currentVersionId: version.id }
  });
}

export function internalPathForUpload(adapter: StorageAdapter, input: {
  fileName: string;
  workspaceId?: string | null;
  folderId?: string | null;
  uploadedBy?: string | null;
}) {
  return adapter.generateInternalPath(input);
}
