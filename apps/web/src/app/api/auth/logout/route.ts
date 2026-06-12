import { ok, unexpected } from "@/lib/api-response";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

export async function POST() {
  try {
    const user = await getSessionUser();
    await clearSessionCookie();
    if (user) {
      await writeAudit({ actorId: user.id, action: "auth.logout", entity: "User", entityId: user.id });
    }
    return ok({ signedOut: true });
  } catch (error) {
    return unexpected(error);
  }
}
