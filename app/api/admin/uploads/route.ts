import { okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const url = new URL(req.url);
  const take = Math.min(Number(url.searchParams.get("take") ?? 60), 200) || 60;
  const cursor = url.searchParams.get("cursor");

  const total = await prisma.upload.count();

  const rows = await prisma.upload.findMany({
    take: take + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      size: true,
      channelId: true,
      messageId: true,
      accessRevoked: true,
      createdAt: true,
      uploadedBy: { select: { id: true, username: true, displayName: true } },
    },
  });

  let nextCursor: string | null = null;
  const slice = rows.slice(0, take);
  if (rows.length > take) {
    nextCursor = slice[slice.length - 1]?.id ?? null;
  }

  return okJson({
    uploads: slice.map((u) => ({
      id: u.id,
      originalName: u.originalName,
      mimeType: u.mimeType,
      size: u.size,
      channelId: u.channelId,
      messageId: u.messageId,
      accessRevoked: u.accessRevoked,
      createdAt: u.createdAt.toISOString(),
      uploader: u.uploadedBy,
    })),
    nextCursor,
    total,
  });
}
