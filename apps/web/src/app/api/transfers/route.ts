import bcrypt from "bcryptjs";
import { prisma } from "@nas/database";
import { apiCodes, createTransferSchema, permissions } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { secureToken, publicTransferUrl } from "@/lib/tokens";
import { writeAudit } from "@/lib/audit";

export async function GET() {
  try {
    const { user, response } = await requireApiUser(permissions.createTransferLinks);
    if (response) return response;

    const transfers = await prisma.transfer.findMany({
      where: user.role?.slug === "admin" ? {} : { ownerId: user.id },
      include: {
        files: { include: { file: true } },
        shareLinks: true,
        workspace: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    return ok({ transfers });
  } catch (error) {
    return unexpected(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, response } = await requireApiUser(permissions.createTransferLinks);
    if (response) return response;

    const parsed = createTransferSchema.safeParse(await request.json());
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "Transfer details are not valid.", details: parsed.error.flatten() }, 400);
    }

    if (parsed.data.security === "PASSWORD" && !parsed.data.password) {
      return fail({ code: apiCodes.badRequest, message: "Password-protected links need a password." }, 400);
    }

    const files = await prisma.file.findMany({
      where: { id: { in: parsed.data.fileIds } },
      select: { id: true, workspaceId: true, uploaderId: true }
    });
    if (files.length !== parsed.data.fileIds.length) {
      return fail({ code: apiCodes.notFound, message: "One or more selected files were not found." }, 404);
    }

    if (user.role?.slug !== "admin") {
      const workspaceIds = files.map((file) => file.workspaceId).filter((id): id is string => Boolean(id));
      const memberships = await prisma.workspaceMember.findMany({
        where: { userId: user.id, workspaceId: { in: workspaceIds } },
        select: { workspaceId: true }
      });
      const memberSet = new Set(memberships.map((item) => item.workspaceId));
      const canUseAll = files.every((file) => file.uploaderId === user.id || (file.workspaceId && memberSet.has(file.workspaceId)));
      if (!canUseAll) {
        return fail({ code: apiCodes.forbidden, message: "You cannot create a transfer for one or more files." }, 403);
      }
    }

    const token = secureToken(24);
    const passwordHash = parsed.data.password ? await bcrypt.hash(parsed.data.password, 12) : null;
    const workspaceId = files.find((file) => file.workspaceId)?.workspaceId ?? null;

    const transfer = await prisma.transfer.create({
      data: {
        title: parsed.data.title,
        message: parsed.data.message,
        ownerId: user.id,
        workspaceId,
        deliveryMode: parsed.data.deliveryMode,
        security: parsed.data.security,
        recipients: parsed.data.recipients,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        files: {
          create: files.map((file) => ({ fileId: file.id }))
        },
        shareLinks: {
          create: {
            token,
            deliveryMode: parsed.data.deliveryMode,
            security: parsed.data.security,
            passwordHash,
            otpEmail: parsed.data.security === "EMAIL_OTP" ? parsed.data.recipients[0] : null,
            expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null
          }
        }
      },
      include: {
        files: { include: { file: true } },
        shareLinks: true
      }
    });

    await writeAudit({ actorId: user.id, action: "transfer.create", entity: "Transfer", entityId: transfer.id });
    return ok({
      transfer,
      link: publicTransferUrl(token)
    });
  } catch (error) {
    return unexpected(error);
  }
}
