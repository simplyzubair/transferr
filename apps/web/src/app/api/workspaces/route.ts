import { prisma } from "@nas/database";
import { apiCodes, createWorkspaceSchema, permissions } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { hasPermission } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { writeAudit } from "@/lib/audit";

export async function GET() {
  try {
    const { user, response } = await requireApiUser(permissions.viewFiles);
    if (response) return response;

    const workspaces = await prisma.workspace.findMany({
      where:
        user.role?.slug === "admin"
          ? {}
          : {
              members: { some: { userId: user.id } }
            },
      include: {
        members: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { files: true, folders: true, transfers: true } }
      },
      orderBy: { updatedAt: "desc" }
    });

    return ok({ workspaces });
  } catch (error) {
    return unexpected(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, response } = await requireApiUser();
    if (response) return response;
    if (!hasPermission(user, permissions.manageWorkspaces)) {
      return fail({ code: apiCodes.forbidden, message: "You cannot create workspaces." }, 403);
    }

    const parsed = createWorkspaceSchema.safeParse(await request.json());
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "Workspace details are not valid.", details: parsed.error.flatten() }, 400);
    }

    const baseSlug = slugify(parsed.data.name);
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.workspace.findUnique({ where: { slug } })) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    const workspace = await prisma.workspace.create({
      data: {
        name: parsed.data.name,
        slug,
        clientName: parsed.data.clientName,
        quotaBytes: parsed.data.quotaBytes ? BigInt(parsed.data.quotaBytes) : null,
        createdById: user.id,
        members: {
          create: {
            userId: user.id,
            role: "OWNER"
          }
        }
      }
    });

    await writeAudit({ actorId: user.id, action: "workspace.create", entity: "Workspace", entityId: workspace.id });
    return ok({ workspace });
  } catch (error) {
    return unexpected(error);
  }
}
