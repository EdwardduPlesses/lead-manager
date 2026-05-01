import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const COOKIE = "lm_experience_id";
const HEADER = "x-lead-manager-experience-id";

/**
 * Whop opens member apps at `/experiences/[experienceId]`. We persist that id on the request
 * (and cookie) so `/api/lead-manager/*` and `/leads/*` share the same Supabase scope without
 * threading the segment through every fetch.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const fromUrl = pathname.match(/^\/experiences\/([^/]+)/)?.[1]?.trim() || "";
  const fromCookie = request.cookies.get(COOKIE)?.value?.trim() || "";

  const fallback =
    process.env.NEXT_PUBLIC_WHOP_EXPERIENCE_ID?.trim() ||
    process.env.LEAD_MANAGER_EXPERIENCE_ID?.trim() ||
    "default";

  const experienceId = fromUrl || fromCookie || fallback;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(HEADER, experienceId);

  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });

  if (fromUrl) {
    res.cookies.set(COOKIE, fromUrl, {
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
