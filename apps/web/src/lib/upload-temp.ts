import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import type { Readable } from "node:stream";
import { uploadTempRoot } from "./env";

function sessionRoot(uploadId: string) {
  return path.resolve(uploadTempRoot(), uploadId.replace(/[^a-zA-Z0-9_-]/g, ""));
}

export async function saveChunk(uploadId: string, index: number, stream: Readable) {
  const folder = sessionRoot(uploadId);
  await mkdir(folder, { recursive: true });
  const target = path.join(folder, `${index}.part`);
  await pipeline(stream, createWriteStream(target));
  const info = await stat(target);
  return { path: target, size: info.size };
}

export async function combineChunks(uploadId: string, totalChunks: number, targetPath: string) {
  await mkdir(path.dirname(targetPath), { recursive: true });
  const writer = createWriteStream(targetPath);
  for (let index = 0; index < totalChunks; index += 1) {
    await pipeline(createReadStream(path.join(sessionRoot(uploadId), `${index}.part`)), writer, { end: false });
  }
  writer.end();
  await new Promise<void>((resolve, reject) => {
    writer.on("finish", resolve);
    writer.on("error", reject);
  });
  return targetPath;
}

export async function listChunkFiles(uploadId: string) {
  const folder = sessionRoot(uploadId);
  return readdir(folder).catch(() => []);
}

export async function cleanupUpload(uploadId: string) {
  await rm(sessionRoot(uploadId), { recursive: true, force: true });
}
