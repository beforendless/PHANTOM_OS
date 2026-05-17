import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/constants";

function safeInternalPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/app";
  return raw;
}

const PROTECT_PREFIXES = ["/app", "/settings", "/admin", "/profile"] as const;

function forbiddenAdminApi() {
  return NextResponse.json(
    { ok: false as const, error: { code: "FORBIDDEN", message: "Administrator access required" } },
    { status: 403 },
  );
}

function unauthorizedJson() {
  return NextResponse.json(
    { ok: false as const, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
    { status: 401 },
  );
}

async function staffGate(req: NextRequest): Promise<"ok" | "no-auth" | "forbidden"> {
  const cookie = req.headers.get("cookie") ?? "";
  const origin = req.nextUrl.origin;
  const res = await fetch(new URL("/api/auth/session", origin), {
    headers: { cookie },
    cache: "no-store",
  }).catch(() => null);
  if (!res) return "no-auth";
  if (res.status === 401) return "no-auth";
  const json = (await res.json().catch(() => null)) as
    | { ok?: boolean; data?: { role?: string } }
    | null;
  if (!json?.ok || !json.data) return "no-auth";
  const role = json.data.role;
  if (role === "OWNER" || role === "ADMIN") return "ok";
  return "forbidden";
}

export async function middleware(req: NextRequest) {
  const hasSession = Boolean(req.cookies.get(SESSION_COOKIE)?.value);
  const path = req.nextUrl.pathname;

  const needsAuth = PROTECT_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
  const isAdminApi = path === "/api/admin" || path.startsWith("/api/admin/");

  if (isAdminApi) {
    if (!hasSession) return unauthorizedJson();
    const gate = await staffGate(req);
    if (gate === "no-auth") return unauthorizedJson();
    if (gate === "forbidden") return forbiddenAdminApi();
    return NextResponse.next();
  }

  if (needsAuth && !hasSession) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    if (!hasSession) {
      const login = new URL("/login", req.url);
      login.searchParams.set("next", path);
      return NextResponse.redirect(login);
    }
    const gate = await staffGate(req);
    if (gate === "no-auth") {
      const login = new URL("/login", req.url);
      login.searchParams.set("next", path);
      return NextResponse.redirect(login);
    }
    if (gate === "forbidden") {
      return NextResponse.redirect(new URL("/app", req.url));
    }
  }

  if (hasSession && (path === "/login" || path === "/register")) {
    const nextUrl = safeInternalPath(req.nextUrl.searchParams.get("next"));
    return NextResponse.redirect(new URL(nextUrl, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/app/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/profile/:path*",
    "/profile",
    "/api/admin/:path*",
    "/login",
    "/register",
  ],
};
