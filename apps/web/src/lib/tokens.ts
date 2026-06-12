import crypto from "node:crypto";

export function secureToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function publicTransferUrl(token: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/share/${token}`;
}

export function publicAccessUrl(token: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/access/${token}`;
}
