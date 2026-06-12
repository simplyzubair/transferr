import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@nas/database";
import { appBaseUrl } from "@/lib/env";
import { setSessionCookie } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

type GoogleUserInfo = {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("nas_oauth_state")?.value;
  cookieStore.delete("nas_oauth_state");

  if (!code || !state || state !== expectedState) {
    return NextResponse.redirect(new URL("/?auth=google-failed", appBaseUrl()));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/?auth=google-not-configured", appBaseUrl()));
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appBaseUrl().replace(/\/$/, "")}/api/auth/google/callback`,
        grant_type: "authorization_code"
      })
    });
    if (!tokenResponse.ok) throw new Error("Google token exchange failed");
    const token = (await tokenResponse.json()) as { access_token: string };

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { authorization: `Bearer ${token.access_token}` }
    });
    if (!profileResponse.ok) throw new Error("Google profile fetch failed");
    const profile = (await profileResponse.json()) as GoogleUserInfo;
    if (!profile.email || profile.email_verified === false) {
      return NextResponse.redirect(new URL("/?auth=google-email-unverified", appBaseUrl()));
    }

    const memberRole = await prisma.role.findUnique({ where: { slug: "team-member" } });
    const user = await prisma.user.upsert({
      where: { email: profile.email.toLowerCase() },
      update: {
        googleId: profile.sub,
        name: profile.name,
        avatarUrl: profile.picture,
        status: "ACTIVE"
      },
      create: {
        email: profile.email.toLowerCase(),
        googleId: profile.sub,
        name: profile.name,
        avatarUrl: profile.picture,
        roleId: memberRole?.id
      }
    });

    await setSessionCookie(user.id);
    await writeAudit({ actorId: user.id, action: "auth.google_login", entity: "User", entityId: user.id });
    return NextResponse.redirect(new URL("/dashboard", appBaseUrl()));
  } catch {
    return NextResponse.redirect(new URL("/?auth=google-failed", appBaseUrl()));
  }
}
