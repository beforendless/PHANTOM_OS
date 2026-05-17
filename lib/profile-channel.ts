import { prisma } from "@/lib/prisma";

/** First text channel in the earliest joined space (vault staging for profile uploads). */
export async function resolveProfileStagingChannel(userId: string): Promise<string | null> {
  const m = await prisma.spaceMember.findMany({
    where: { userId },
    orderBy: { joinedAt: "asc" },
    select: {
      space: {
        select: {
          textChannels: {
            orderBy: { position: "asc" },
            take: 1,
            select: { id: true },
          },
        },
      },
    },
  });
  for (const row of m) {
    const cid = row.space.textChannels[0]?.id;
    if (cid) return cid;
  }
  return null;
}
