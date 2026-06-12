import { prisma } from "@nas/database";
import { ok, unexpected } from "@/lib/api-response";
import { requireApiUser } from "@/lib/guards";

export async function GET() {
  try {
    const { user, response } = await requireApiUser();
    if (response) return response;

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    return ok({ notifications });
  } catch (error) {
    return unexpected(error);
  }
}

export async function PATCH() {
  try {
    const { user, response } = await requireApiUser();
    if (response) return response;

    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() }
    });
    return ok({ read: true });
  } catch (error) {
    return unexpected(error);
  }
}
