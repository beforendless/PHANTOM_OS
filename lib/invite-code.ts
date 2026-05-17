import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";

export function generateInviteSlug(): string {
  const hex = randomBytes(10).toString("hex").toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 20)}`;
}

export async function createUniqueInviteCode(): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const code = generateInviteSlug();
    const clash = await prisma.inviteCode.findUnique({ where: { code }, select: { id: true } });
    if (!clash) return code;
  }
  throw new Error("Could not mint invite");
}
