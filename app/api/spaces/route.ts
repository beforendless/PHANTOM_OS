import { getCurrentUser } from "@/lib/auth";
import { errJson, okJson } from "@/lib/api-result";
import { prisma } from "@/lib/prisma";
import type { ChatSpace } from "@/lib/chat-types";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return errJson("UNAUTHORIZED", "Authentication required", 401);
  }

  const rows = await prisma.space.findMany({
    where: { members: { some: { userId: user.id } } },
    orderBy: { name: "asc" },
    include: {
      textChannels: { where: { archived: false }, orderBy: { position: "asc" } },
      voiceChannels: { where: { archived: false }, orderBy: { position: "asc" } },
      members: {
        where: { userId: user.id },
        take: 1,
      },
    },
  });

  const data: ChatSpace[] = rows.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    viewerRole: s.members[0]?.role ?? "GUEST",
    textChannels: s.textChannels,
    voiceChannels: s.voiceChannels,
  }));

  return okJson(data);
}
