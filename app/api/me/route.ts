import { errJson, okJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ME_PUBLIC_SELECT } from "@/lib/me-queries";
import { serializeMeProjection } from "@/lib/me-serialize";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      ...ME_PUBLIC_SELECT,
      sessions: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, createdAt: true, userAgent: true, ipAddr: true },
      },
    },
  });
  if (!row) return errJson("NOT_FOUND", "User missing", 404);

  const { sessions, ...rest } = row;
  return okJson({
    user: serializeMeProjection(rest),
    sessions: sessions.map((s) => ({
      id: s.id,
      createdAt: s.createdAt.toISOString(),
      userAgent: s.userAgent,
      ipAddr: s.ipAddr,
    })),
  });
}
