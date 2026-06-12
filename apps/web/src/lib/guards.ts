import { apiCodes } from "@nas/shared";
import { getSessionUser, hasPermission } from "./auth";
import { fail } from "./api-response";

export async function requireApiUser(permission?: string) {
  const user = await getSessionUser();
  if (!user) {
    return { user: null, response: fail({ code: apiCodes.unauthorized, message: "Please sign in first." }, 401) };
  }
  if (permission && !hasPermission(user, permission)) {
    return { user: null, response: fail({ code: apiCodes.forbidden, message: "You do not have access to this action." }, 403) };
  }
  return { user, response: null };
}
