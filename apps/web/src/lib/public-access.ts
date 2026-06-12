import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@nas/database";
import { apiCodes } from "@nas/shared";
import { fail } from "./api-response";

const encoder = new TextEncoder();

function secret() {
  return encoder.encode(process.env.AUTH_SECRET ?? "dev-only-change-this-secret");
}

export function publicAccessCookieName(token: string) {
  return `transferr_access_${token.slice(0, 18)}`;
}

export async function getPublicAccessGrant(token: string) {
  return prisma.publicAccessGrant.findUnique({
    where: { token },
    include: {
      workspace: { select: { id: true, name: true, quotaBytes: true, usedBytes: true } },
      folder: { select: { id: true, name: true } }
    }
  });
}

export type PublicAccessGrantWithScope = NonNullable<Awaited<ReturnType<typeof getPublicAccessGrant>>>;

export function publicAccessUnavailable(grant: PublicAccessGrantWithScope | null) {
  if (!grant) return fail({ code: apiCodes.notFound, message: "This access link does not exist." }, 404);
  if (grant.revokedAt) {
    return fail({ code: apiCodes.forbidden, message: "This access link has been revoked." }, 403);
  }
  if (grant.expiresAt && grant.expiresAt < new Date()) {
    return fail({ code: "ACCESS_EXPIRED", message: "This access link has expired." }, 410);
  }
  return null;
}

export function passphraseFromRequest(request: Request) {
  const url = new URL(request.url);
  return request.headers.get("x-access-passphrase") ?? url.searchParams.get("passphrase") ?? "";
}

export async function setPublicAccessCookie(token: string, grantId: string) {
  const cookieStore = await cookies();
  const value = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(grantId)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());

  cookieStore.set(publicAccessCookieName(token), value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/`,
    maxAge: 60 * 60 * 12
  });
}

async function hasPublicAccessCookie(token: string, grantId: string) {
  const cookieStore = await cookies();
  const value = cookieStore.get(publicAccessCookieName(token))?.value;
  if (!value) return false;
  try {
    const verified = await jwtVerify(value, secret());
    return verified.payload.sub === grantId;
  } catch {
    return false;
  }
}

export async function validatePublicAccessGrant(grant: PublicAccessGrantWithScope, request: Request) {
  const parts = new URL(request.url).pathname.split("/").filter(Boolean);
  const marker = parts.includes("public-access") ? "public-access" : "access";
  const token = parts[parts.indexOf(marker) + 1] ?? "";
  if (token && (await hasPublicAccessCookie(token, grant.id))) return null;

  const ok = await bcrypt.compare(passphraseFromRequest(request), grant.passphraseHash);
  if (!ok) {
    return fail({ code: "ACCESS_PASSPHRASE_REQUIRED", message: "Enter the access phrase to continue." }, 401);
  }
  return null;
}

export function fileScopeWhere(grant: PublicAccessGrantWithScope) {
  return {
    workspaceId: grant.workspaceId ?? null,
    ...(grant.folderId ? { folderId: grant.folderId } : {})
  };
}
