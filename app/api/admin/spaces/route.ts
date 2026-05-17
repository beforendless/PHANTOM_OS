import { errJson, okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { slugFromName } from "@/lib/admin-slug";
import { writeAuditLog } from "@/lib/audit-log";
import { emitAdminRealtime } from "@/lib/admin-realtime";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const rows = await prisma.space.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { members: true, textChannels: true, voiceChannels: true } },
    },
  });

  return okJson({
    spaces: rows.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      iconUrl: s.iconUrl,
      createdAt: s.createdAt.toISOString(),
      memberCount: s._count.members,
      textChannelCount: s._count.textChannels,
      voiceChannelCount: s._count.voiceChannels,
    })),
  });
}

export async function POST(req: Request) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  let body: { name?: string; slug?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  if (!name) return errJson("INVALID_BODY", "name required", 400);

  let slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase().slice(0, 64) : "";
  if (!slug) slug = slugFromName(name);

  let uniqueSlug = slug;
  for (let n = 0; n < 20; n++) {
    const clash = await prisma.space.findUnique({ where: { slug: uniqueSlug }, select: { id: true } });
    if (!clash) break;
    uniqueSlug = `${slug}-${n + 2}`;
  }

  const space = await prisma.space.create({
    data: {
      name,
      slug: uniqueSlug,
      members: {
        create: { userId: actor.id, role: "OWNER" },
      },
      textChannels: {
        create: { name: "general", position: 0 },
      },
    },
  });

  await writeAuditLog({
    actorId: actor.id,
    action: "SPACE_CREATE",
    targetType: "SPACE",
    targetId: space.id,
    metadata: { name: space.name, slug: space.slug },
  });

  emitAdminRealtime("admin:channel-updated", { spaceId: space.id, kind: "space-created" });

  return okJson({
    space: {
      id: space.id,
      name: space.name,
      slug: space.slug,
      createdAt: space.createdAt.toISOString(),
    },
  });
}
