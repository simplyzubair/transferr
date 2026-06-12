import { Readable } from "node:stream";
import { Worker } from "bullmq";
import sharp from "sharp";
import { prisma } from "@nas/database";
import { createStorageAdapter } from "@nas/storage";
import { localStorageRoot } from "./runtime";

function redisConnection() {
  return {
    host: process.env.REDIS_HOST ?? "localhost",
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null
  };
}

async function streamToBuffer(stream: NodeJS.ReadableStream) {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function storageFor(file: { storageProvider: { type: string; config: unknown } | null }) {
  if (file.storageProvider) {
    return createStorageAdapter({
      type: file.storageProvider.type as "LOCAL" | "SFTP",
      config: file.storageProvider.config as Record<string, unknown>
    });
  }
  return createStorageAdapter({ type: "LOCAL", config: { root: localStorageRoot() } });
}

const previewWorker = new Worker(
  "preview-generation",
  async (job) => {
    const fileId = job.data.fileId as string;
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: { storageProvider: true }
    });
    if (!file) return;

    let asset = await prisma.previewAsset.findFirst({
      where: { fileId: file.id, kind: "thumbnail" },
      orderBy: { createdAt: "desc" }
    });
    asset ??= await prisma.previewAsset.create({
      data: {
        fileId: file.id,
        storageProviderId: file.storageProviderId,
        kind: "thumbnail",
        status: "PENDING"
      }
    });

    const imageTypes = new Set(["jpg", "jpeg", "png", "gif", "webp"]);
    if (!file.extension || !imageTypes.has(file.extension)) {
      await prisma.previewAsset.update({
        where: { id: asset.id },
        data: { status: "UNSUPPORTED", error: "Preview worker currently supports raster image thumbnails." }
      });
      return;
    }

    const adapter = await storageFor(file);
    await prisma.previewAsset.update({ where: { id: asset.id }, data: { status: "PROCESSING" } });

    try {
      const source = await streamToBuffer(await adapter.getFileStream(file.storagePath));
      const output = await sharp(source).resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
      const previewPath = `previews/${file.id}/thumbnail.jpg`;
      await adapter.putFile({
        path: previewPath,
        stream: Readable.from(output),
        contentType: "image/jpeg",
        size: output.length
      });
      const metadata = await sharp(output).metadata();
      await prisma.previewAsset.update({
        where: { id: asset.id },
        data: {
          status: "READY",
          storagePath: previewPath,
          mimeType: "image/jpeg",
          width: metadata.width,
          height: metadata.height,
          error: null
        }
      });
    } catch (error) {
      await prisma.previewAsset.update({
        where: { id: asset.id },
        data: {
          status: "FAILED",
          error: error instanceof Error ? error.message : "Preview generation failed"
        }
      });
      throw error;
    }
  },
  { connection: redisConnection(), concurrency: Number(process.env.PREVIEW_WORKER_CONCURRENCY ?? 2) }
);

const notificationWorker = new Worker(
  "notifications",
  async (job) => {
    console.log(`Notification job ${job.name}`, job.data);
  },
  { connection: redisConnection(), concurrency: 5 }
);

previewWorker.on("failed", (job, error) => {
  console.error(`Preview job ${job?.id} failed`, error);
});

notificationWorker.on("failed", (job, error) => {
  console.error(`Notification job ${job?.id} failed`, error);
});

console.log("NAS Transfer Hub worker started.");
