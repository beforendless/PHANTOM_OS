import { errJson, okJson } from "@/lib/api-result";
import { normalizeEmail, normalizeLoginIdentifier } from "@/lib/auth-ident";
import { shouldThrottleLogin } from "@/lib/login-rate-limit";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { clientIp } from "@/lib/request-meta";
import { SESSION_COOKIE, createSessionRecord, sessionCookieOptions } from "@/lib/session";

/** bcrypt hash unrelated to prod data — aligns timing when login fails. */
const DUMMY_PW_HASH = "$2a$12$H8veZyDzEd15HdwYS1U.fuvmiW57kDt0o.JQ8jJ9FZ9MP5hPn96Ea";

export async function POST(req: Request) {
  try {
    const throttleKey =
      clientIp(req) ??
      req.headers.get("cf-connecting-ip")?.trim() ??
      req.headers.get("user-agent")?.slice(0, 80) ??
      "unknown";
    if (shouldThrottleLogin(throttleKey)) {
      return errJson("RATE_LIMIT", "Too many attempts. Try later.", 429);
    }

    const body = (await req.json()) as {
      login?: string;
      password?: string;
      remember?: boolean;
    };
    const lid = normalizeLoginIdentifier(body.login ?? "");
    const password = body.password ?? "";
    if (!lid || !password) return errJson("INVALID_BODY", "Login and password required", 400);

    let user;
    if (lid.includes("@")) {
      const email = normalizeEmail(lid);
      if (!email) return errJson("INVALID_BODY", "Invalid email handle", 400);
      user = await prisma.user.findUnique({ where: { email } });
    } else {
      user = await prisma.user.findUnique({ where: { username: lid } });
    }

    let accepted = false;
    if (user && user.status === "ACTIVE") {
      accepted = await verifyPassword(password, user.passwordHash);
    } else {
      await verifyPassword(password, DUMMY_PW_HASH);
    }

    if (!user || user.status !== "ACTIVE" || !accepted) {
      return errJson("INVALID_AUTH", "Invalid credentials", 401);
    }

    const ua = req.headers.get("user-agent");
    const ip = clientIp(req);
    const { token, expiresAt } = await createSessionRecord(user.id, {
      userAgent: ua,
      ipAddr: ip,
      remember: Boolean(body.remember),
    });

    const res = okJson({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      email: user.email,
    });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
    return res;
  } catch {
    return errJson("INTERNAL", "Login failed", 500);
  }
}
