import { prisma } from "@/lib/prisma";
import { ME_PUBLIC_SELECT } from "@/lib/me-queries";
import { serializeMeProjection, type MeProjection } from "@/lib/me-serialize";

export async function loadMeWithSessions(userId: string): Promise<{
  user: MeProjection;
  sessions: { id: string; createdAt: string; userAgent: string | null; ipAddr: string | null }[];
}> {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...ME_PUBLIC_SELECT,
      sessions: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, createdAt: true, userAgent: true, ipAddr: true },
      },
    },
  });
  if (!row) {
    throw new Error("User row missing");
  }
  const { sessions, ...rest } = row;
  return {
    user: serializeMeProjection(rest),
    sessions: sessions.map((s) => ({
      id: s.id,
      createdAt: s.createdAt.toISOString(),
      userAgent: s.userAgent,
      ipAddr: s.ipAddr,
    })),
  };
}
