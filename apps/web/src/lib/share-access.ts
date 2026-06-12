import bcrypt from "bcryptjs";
import { prisma } from "@nas/database";
import { apiCodes } from "@nas/shared";
import { fail } from "./api-response";

export type ShareLinkWithTransfer = NonNullable<
  Awaited<ReturnType<typeof getShareLinkForToken>>
>;

export async function getShareLinkForToken(token: string) {
  return prisma.shareLink.findUnique({
    where: { token },
    include: {
      transfer: {
        include: {
          files: {
            include: {
              file: {
                include: {
                  uploader: { select: { id: true, name: true, email: true } },
                  workspace: { select: { id: true, name: true } },
                  storageProvider: true,
                  previewAssets: true
                }
              }
            }
          }
        }
      }
    }
  });
}

export function shareLinkUnavailable(link: ShareLinkWithTransfer | null) {
  if (!link) return fail({ code: apiCodes.notFound, message: "This link does not exist." }, 404);
  if (link.revokedAt || link.transfer.status === "REVOKED") {
    return fail({ code: apiCodes.forbidden, message: "This link has been revoked." }, 403);
  }
  const expiresAt = link.expiresAt ?? link.transfer.expiresAt;
  if (expiresAt && expiresAt < new Date()) {
    return fail({ code: "LINK_EXPIRED", message: "This link has expired." }, 410);
  }
  return null;
}

export async function validateShareSecret(link: ShareLinkWithTransfer, request: Request) {
  if (link.security === "PUBLIC") return null;

  const url = new URL(request.url);
  const password = request.headers.get("x-link-password") ?? url.searchParams.get("password");
  const otp = request.headers.get("x-link-otp") ?? url.searchParams.get("otp");

  if (link.security === "PASSWORD") {
    const ok = await bcrypt.compare(password ?? "", link.passwordHash ?? "");
    if (!ok) {
      return fail({ code: "LINK_PASSWORD_REQUIRED", message: "Enter the link password to continue." }, 401);
    }
  }

  if (link.security === "EMAIL_OTP") {
    if (!link.otpHash || !link.otpExpiresAt || link.otpExpiresAt < new Date()) {
      return fail({ code: "OTP_REQUIRED", message: "A fresh email code is required for this link." }, 401);
    }
    const ok = await bcrypt.compare(otp ?? "", link.otpHash);
    if (!ok) {
      return fail({ code: "OTP_REQUIRED", message: "A valid email code is required for this link." }, 401);
    }
  }

  return null;
}
