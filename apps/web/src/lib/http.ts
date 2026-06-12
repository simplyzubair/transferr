import { Readable } from "node:stream";

export function nodeStreamResponse(
  stream: Readable,
  init?: ResponseInit
) {
  return new Response(Readable.toWeb(stream) as ReadableStream, init);
}

export function attachmentHeaders(fileName: string, contentType = "application/octet-stream") {
  const safeName = fileName.replace(/[\r\n"]/g, "_");
  return {
    "content-type": contentType,
    "content-disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    "cache-control": "private, no-store"
  };
}

export function requestIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}
