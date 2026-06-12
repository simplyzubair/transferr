import { NextRequest } from "next/server";
import { prisma } from "@nas/database";
import { apiCodes, loginSchema } from "@nas/shared";
import { fail, ok, unexpected } from "@/lib/api-response";
import { publicUser, setSessionCookie, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { requestIp } from "@/lib/http";
import { writeAudit } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return fail({ code: apiCodes.badRequest, message: "Check your email and password.", details: parsed.error.flatten() }, 400);
    }

    const limited = rateLimit(`login:${requestIp(request)}:${parsed.data.email}`, 8, 15 * 60 * 1000);
    if (!limited.allowed) {
      return fail({ code: "RATE_LIMITED", message: "Too many sign-in attempts. Try again shortly." }, 429);
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        userPermissions: { include: { permission: true } }
      }
    });

    if (!user || user.status !== "ACTIVE" || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return fail({ code: apiCodes.unauthorized, message: "Invalid email or password." }, 401);
    }

    await setSessionCookie(user.id);
    await writeAudit({ actorId: user.id, action: "auth.login", entity: "User", entityId: user.id });
    return ok({ user: publicUser(user) });
  } catch (error) {
    return unexpected(error);
  }
}
