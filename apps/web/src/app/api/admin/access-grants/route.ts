import bcrypt from "bcryptjs";
import { prisma } from "@nas/database";
import { apiCodes, permissions, publicAccessGrantSchema } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { secureToken, publicAccessUrl } from "@/lib/tokens";
import { writeAudit } from "@/lib/audit";

export async function GET() {
  try {
    const { response } = await requireApiUser(permissions.manageWorkspaces);
    if (response) return response;

    const grants = await prisma.publicAccessGrant.findMany({
      include: {
        workspace: { select: { id: true, name: true } },
        folder: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, email: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    return ok({
      grants: grants.map((grant) => ({
        ...grant,
        accessUrl: publicAccessUrl(grant.token),
        passphraseHash: undefined
      }))
    });
  } catch (error) {
    return unexpected(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, response } = await requireApiUser(permissions.manageWorkspaces);
    if (response) return response;

    const parsed = publicAccessGrantSchema.safeParse(await request.json());
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "Access settings are not valid.", details: parsed.error.flatten() }, 400);
    }
    if (!parsed.data.allowUpload && !parsed.data.allowDownload) {
      return fail({ code: apiCodes.badRequest, message: "Allow at least upload or download." }, 400);
    }

    if (parsed.data.workspaceId) {
      const workspace = await prisma.workspace.findUnique({ where: { id: parsed.data.workspaceId } });
      if (!workspace) return fail({ code: apiCodes.notFound, message: "Workspace was not found." }, 404);
    }

    const token = secureToken(20);
    const grant = await prisma.publicAccessGrant.create({
      data: {
        name: parsed.data.name,
        token,
        passphraseHash: await bcrypt.hash(parsed.data.passphrase, 12),
        allowUpload: parsed.data.allowUpload,
        allowDownload: parsed.data.allowDownload,
        workspaceId: parsed.data.workspaceId,
        folderId: parsed.data.folderId,
        maxUploadBytes: parsed.data.maxUploadBytes ? BigInt(parsed.data.maxUploadBytes) : null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        createdById: user.id
      },
      include: {
        workspace: { select: { id: true, name: true } },
        folder: { select: { id: true, name: true } }
      }
    });

    await writeAudit({ actorId: user.id, action: "public_access.create", entity: "PublicAccessGrant", entityId: grant.id });
    return ok({
      grant: {
        ...grant,
        accessUrl: publicAccessUrl(token),
        passphraseHash: undefined
      }
    });
  } catch (error) {
    return unexpected(error);
  }
}
