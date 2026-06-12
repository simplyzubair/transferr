import { prisma } from "@nas/database";
import { apiCodes, createUserSchema, permissions } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";
import { hashPassword } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

export async function GET() {
  try {
    const { response } = await requireApiUser(permissions.manageUsers);
    if (response) return response;

    const users = await prisma.user.findMany({
      include: { role: true },
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return ok({ users });
  } catch (error) {
    return unexpected(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, response } = await requireApiUser(permissions.manageUsers);
    if (response) return response;

    const parsed = createUserSchema.safeParse(await request.json());
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "User details are not valid.", details: parsed.error.flatten() }, 400);
    }

    const role = await prisma.role.findUnique({ where: { slug: parsed.data.roleSlug } });
    if (!role) {
      return fail({ code: apiCodes.badRequest, message: "Selected role does not exist." }, 400);
    }

    const created = await prisma.user.create({
      data: {
        email: parsed.data.email,
        name: parsed.data.name,
        passwordHash: await hashPassword(parsed.data.password),
        roleId: role.id,
        quotaBytes: parsed.data.quotaBytes ? BigInt(parsed.data.quotaBytes) : null
      },
      include: { role: true }
    });

    await writeAudit({ actorId: user.id, action: "user.create", entity: "User", entityId: created.id });
    return ok({ user: created });
  } catch (error) {
    return unexpected(error);
  }
}
