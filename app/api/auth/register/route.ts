import { errJson, okJson } from "@/lib/api-result";
import { isValidSignupUsername, normalizeEmail, normalizeUsername } from "@/lib/auth-ident";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { clientIp } from "@/lib/request-meta";
import { SESSION_COOKIE, createSessionRecord, sessionCookieOptions } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
      displayName?: string;
      email?: string;
      inviteCode?: string;
    };
    const username = normalizeUsername(body.username ?? "");
    const password = body.password ?? "";
    const inviteRaw = body.inviteCode?.trim() ?? "";
    const displayRaw = body.displayName?.trim() ?? "";
    const email = normalizeEmail(body.email);

    if (!username || !password || !inviteRaw) {
      return errJson("INVALID_BODY", "Username, password, and invite required", 400);
    }
    if (!isValidSignupUsername(username)) {
      return errJson("INVALID_USERNAME", "Invalid username format", 400);
    }
    if (password.length < 10) return errJson("WEAK_PASSWORD", "Password too short", 400);

    const displayName = displayRaw.slice(0, 72) || username;

    const takenUser = await prisma.user.findUnique({ where: { username } });
    if (takenUser) return errJson("TAKEN", "Username already taken", 409);

    if (email) {
      const emailTaken = await prisma.user.findUnique({ where: { email } });
      if (emailTaken) return errJson("TAKEN", "Email already registered", 409);
    }

    const inviteRow = await prisma.inviteCode.findUnique({ where: { code: inviteRaw.trim() } });
    if (!inviteRow || inviteRow.revoked) {
      return errJson("INVITE_INVALID", "Invalid or revoked invite", 403);
    }
    if (inviteRow.expiresAt && inviteRow.expiresAt < new Date()) {
      return errJson("INVITE_EXPIRED", "Invite expired", 403);
    }
    if (inviteRow.currentUses >= inviteRow.maxUses) {
      return errJson("INVITE_EXHAUSTED", "Invite exhausted", 403);
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.inviteCode.updateMany({
        where: {
          id: inviteRow.id,
          revoked: false,
          currentUses: inviteRow.currentUses,
        },
        data: {
          currentUses: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        throw Object.assign(new Error("invite race"), { code: "INVITE_RACE", status: 409 });
      }

      return tx.user.create({
        data: {
          username,
          email: email ?? null,
          passwordHash,
          displayName,
          role: "MEMBER",
          status: "ACTIVE",
        },
      });
    });

    const ua = req.headers.get("user-agent");
    const ip = clientIp(req);
    const { token, expiresAt } = await createSessionRecord(user.id, {
      userAgent: ua,
      ipAddr: ip,
      remember: true,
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
  } catch (e) {
    const any = e as { code?: string; status?: number };
    if (any.code === "INVITE_RACE") {
      return errJson(any.code as string, "Invite no longer valid", any.status ?? 409);
    }
    return errJson("INTERNAL", "Registration failed", 500);
  }
}
