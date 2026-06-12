import { PassThrough } from "node:stream";
import archiver from "archiver";
import { prisma } from "@nas/database";
import { apiCodes } from "@nas/shared";
import { fail, unexpected } from "@/lib/api-response";
import { attachmentHeaders, nodeStreamResponse, requestIp } from "@/lib/http";
import { getStorageForFile } from "@/lib/storage";
import { getShareLinkForToken, shareLinkUnavailable, validateShareSecret } from "@/lib/share-access";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const link = await getShareLinkForToken(token);
    const unavailable = shareLinkUnavailable(link);
    if (unavailable) return unavailable;
    if (!link) return fail({ code: apiCodes.notFound, message: "This link does not exist." }, 404);

    const secretError = await validateShareSecret(link, request);
    if (secretError) return secretError;

    const url = new URL(request.url);
    const requestedFileId = url.searchParams.get("fileId");
    const transferFiles = link.transfer.files.map((item) => item.file);
    const files = requestedFileId ? transferFiles.filter((file) => file.id === requestedFileId) : transferFiles;
    if (files.length === 0) {
      return fail({ code: apiCodes.notFound, message: "File was not found on this transfer." }, 404);
    }

    await prisma.$transaction([
      prisma.shareLink.update({
        where: { id: link.id },
        data: { downloadCount: { increment: 1 }, lastAccessedAt: new Date() }
      }),
      prisma.transfer.update({
        where: { id: link.transferId },
        data: { downloadCount: { increment: 1 }, lastAccessedAt: new Date() }
      }),
      ...files.map((file) =>
        prisma.downloadEvent.create({
          data: {
            fileId: file.id,
            transferId: link.transferId,
            shareLinkId: link.id,
            ipAddress: requestIp(request),
            userAgent: request.headers.get("user-agent")
          }
        })
      )
    ]);

    if (files.length === 1) {
      const [file] = files;
      const adapter = await getStorageForFile(file);
      const stream = await adapter.getFileStream(file.storagePath);
      return nodeStreamResponse(stream, { headers: attachmentHeaders(file.name, file.type) });
    }

    const output = new PassThrough();
    const archive = archiver("zip", { zlib: { level: 6 } });
    archive.on("error", (error) => output.destroy(error));
    archive.pipe(output);

    void (async () => {
      for (const file of files) {
        const adapter = await getStorageForFile(file);
        archive.append(await adapter.getFileStream(file.storagePath), { name: file.name });
      }
      await archive.finalize();
    })().catch((error) => output.destroy(error));

    return nodeStreamResponse(output, {
      headers: attachmentHeaders(`${link.transfer.title || "transfer"}.zip`, "application/zip")
    });
  } catch (error) {
    return unexpected(error);
  }
}
