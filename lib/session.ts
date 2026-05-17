import { createHash, randomBytes } from "crypto";

import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export type PhantomSessionCookieOpts = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  expires: Date;
};

export { SESSION_COOKIE };

const DAYS_REMEMBER = 90;
const DAYS_DEFAULT = 14;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createOpaqueToken(): string {
  return randomBytes(32).toString("hex");
}

export async function createSessionRecord(
  userId: string,
  opts?: {
    userAgent?: string | null;
    ipAddr?: string | null;
    remember?: boolean;
  },
): Promise<{ token: string; expiresAt: Date }> {
  const token = createOpaqueToken();
  const tokenHash = hashToken(token);
  const days = opts?.remember ? DAYS_REMEMBER : DAYS_DEFAULT;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      userAgent: opts?.userAgent ?? undefined,
      ipAddr: opts?.ipAddr ?? undefined,
    },
  });
  return { token, expiresAt };
}

export async function findValidSession(token: string) {
  const tokenHash = hashToken(token);
  const row = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          displayName: true,
          role: true,
          avatarUrl: true,
          bio: true,
          customStatus: true,
          presenceStatus: true,
          appearanceTheme: true,
          accentColor: true,
          reducedMotion: true,
          compactUi: true,
          notificationSettings: true,
          privacySettings: true,
          audioSettings: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });
  if (!row || row.expiresAt < new Date()) {
    if (row) {
      await prisma.session.delete({ where: { id: row.id } }).catch(() => undefined);
    }
    return null;
  }
  if (row.user.status !== "ACTIVE") {
    await prisma.session.deleteMany({ where: { userId: row.user.id } }).catch(() => undefined);
    return null;
  }
  return row;
}

export async function deleteSessionByToken(token: string) {
  const tokenHash = hashToken(token);
  await prisma.session.deleteMany({ where: { tokenHash } });
}

export function sessionCookieOptions(expiresAt: Date): PhantomSessionCookieOpts {
  const secure =
    typeof process.env.COOKIE_SECURE === "string"
      ? process.env.COOKIE_SECURE !== "false"
      : process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  };
}
