import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies, headers } from "next/headers";
import { prisma } from "@nas/database";

export const sessionCookieName = "nas_session";
const encoder = new TextEncoder();

function secret() {
  return encoder.encode(process.env.AUTH_SECRET ?? "dev-only-change-this-secret");
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string | null | undefined) {
  if (!hash) return false;
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function setSessionCookie(userId: string) {
  const token = await createSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName);
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const authorization = headerStore.get("authorization");
  const bearer = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
  const token = bearer ?? cookieStore.get(sessionCookieName)?.value;

  if (!token) return null;

  try {
    const verified = await jwtVerify(token, secret());
    const userId = verified.payload.sub;
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true }
            }
          }
        },
        userPermissions: {
          include: { permission: true }
        }
      }
    });

    if (!user || user.status !== "ACTIVE") return null;
    return user;
  } catch {
    return null;
  }
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

export function effectivePermissionKeys(user: SessionUser) {
  const rolePermissions = user.role?.permissions.map((item) => item.permission.key) ?? [];
  const overrides = new Map(user.userPermissions.map((item) => [item.permission.key, item.allowed]));
  const keys = new Set(rolePermissions);
  for (const [key, allowed] of overrides) {
    if (allowed) keys.add(key);
    else keys.delete(key);
  }
  return [...keys];
}

export function hasPermission(user: SessionUser, key: string) {
  return effectivePermissionKeys(user).includes(key);
}

export function publicUser(user: SessionUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role?.slug ?? "user",
    permissions: effectivePermissionKeys(user)
  };
}
