import { fail, ok, unexpected } from "@/lib/api-response";
import { getSessionUser, publicUser } from "@/lib/auth";
import { apiCodes } from "@nas/shared";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return fail({ code: apiCodes.unauthorized, message: "No active session." }, 401);
    }
    return ok({ user: publicUser(user) });
  } catch (error) {
    return unexpected(error);
  }
}
