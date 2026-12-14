import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

const VISITOR_COOKIE = "vid";
const isDev = process.env.NODE_ENV !== "production";

function buildCsp(nonce: string) {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://connect.facebook.net https://bzrcdn.openai.com${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https://www.facebook.com`,
    `font-src 'self' data:`,
    `connect-src 'self' https://www.facebook.com https://connect.facebook.net https://bzr.openai.com https://bzrcdn.openai.com${isDev ? " ws: wss:" : ""}`,
    `frame-src https://www.facebook.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const authed = () => verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/api/")) {
    if (pathname.startsWith("/api/admin/") && pathname !== "/api/admin/login" && !(await authed())) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const loggedIn = await authed();
    if (pathname === "/admin/login") {
      if (loggedIn) return NextResponse.redirect(new URL("/admin/leads", req.url));
    } else if (!loggedIn) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("content-security-policy", csp);

  if (!req.cookies.get(VISITOR_COOKIE)) {
    res.cookies.set(VISITOR_COOKIE, crypto.randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      secure: !isDev,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  // Retired "dq" cookie: blocking is decided only by the Blocked table now.
  if (req.cookies.get("dq")) res.cookies.delete("dq");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
