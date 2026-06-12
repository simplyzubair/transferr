import { prisma } from "@nas/database";
import { apiCodes, permissions, searchSchema } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";

export async function GET(request: Request) {
  try {
    const { user, response } = await requireApiUser(permissions.viewFiles);
    if (response) return response;

    const url = new URL(request.url);
    const parsed = searchSchema.safeParse({
      q: url.searchParams.get("q") ?? undefined,
      type: url.searchParams.get("type") ?? undefined,
      workspaceId: url.searchParams.get("workspaceId") ?? undefined,
      uploaderId: url.searchParams.get("uploaderId") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      minSize: url.searchParams.get("minSize") ?? undefined,
      maxSize: url.searchParams.get("maxSize") ?? undefined,
      tags: url.searchParams.get("tags")?.split(",").filter(Boolean)
    });
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "Search filters are not valid.", details: parsed.error.flatten() }, 400);
    }

    const workspaceIds = await prisma.workspaceMember.findMany({
      where: { userId: user.id },
      select: { workspaceId: true }
    });
    const accessible =
      user.role?.slug === "admin"
        ? {}
        : {
            OR: [
              { uploaderId: user.id },
              { workspaceId: { in: workspaceIds.map((item) => item.workspaceId) } }
            ]
          };

    const files = await prisma.file.findMany({
      where: {
        ...accessible,
        ...(parsed.data.q ? { name: { contains: parsed.data.q, mode: "insensitive" as const } } : {}),
        ...(parsed.data.type ? { type: { contains: parsed.data.type, mode: "insensitive" as const } } : {}),
        ...(parsed.data.workspaceId ? { workspaceId: parsed.data.workspaceId } : {}),
        ...(parsed.data.uploaderId ? { uploaderId: parsed.data.uploaderId } : {}),
        ...(parsed.data.tags?.length ? { tags: { hasEvery: parsed.data.tags } } : {}),
        ...((parsed.data.from || parsed.data.to)
          ? {
              createdAt: {
                ...(parsed.data.from ? { gte: new Date(parsed.data.from) } : {}),
                ...(parsed.data.to ? { lte: new Date(parsed.data.to) } : {})
              }
            }
          : {}),
        ...((parsed.data.minSize !== undefined || parsed.data.maxSize !== undefined)
          ? {
              size: {
                ...(parsed.data.minSize !== undefined ? { gte: BigInt(parsed.data.minSize) } : {}),
                ...(parsed.data.maxSize !== undefined ? { lte: BigInt(parsed.data.maxSize) } : {})
              }
            }
          : {})
      },
      include: {
        uploader: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
        previewAssets: true
      },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    return ok({ files });
  } catch (error) {
    return unexpected(error);
  }
}
