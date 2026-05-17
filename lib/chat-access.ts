import { prisma } from "@/lib/prisma";

export class ChatAccessError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
  ) {
    super(message);
    this.name = "ChatAccessError";
  }
}

export async function requireChannelMember(userId: string, channelId: string) {
  const channel = await prisma.textChannel.findUnique({
    where: { id: channelId },
    include: {
      space: {
        include: {
          members: {
            where: { userId },
          },
        },
      },
    },
  });

  if (!channel || channel.space.members.length === 0) {
    throw new ChatAccessError("Forbidden", "FORBIDDEN", 403);
  }

  return {
    channel,
    spaceId: channel.spaceId,
    membership: channel.space.members[0]!,
  };
}

export async function requireSpaceMember(userId: string, spaceId: string) {
  const m = await prisma.spaceMember.findUnique({
    where: { spaceId_userId: { spaceId, userId } },
  });
  if (!m) {
    throw new ChatAccessError("Forbidden", "FORBIDDEN", 403);
  }
  return m;
}

export async function requireVoiceChannelMember(userId: string, channelId: string, spaceId: string) {
  const vc = await prisma.voiceChannel.findUnique({
    where: { id: channelId },
    include: {
      space: {
        include: {
          members: {
            where: { userId },
          },
        },
      },
    },
  });

  if (!vc || vc.spaceId !== spaceId || vc.space.members.length === 0) {
    throw new ChatAccessError("Forbidden", "FORBIDDEN", 403);
  }

  return { voiceChannel: vc, spaceId: vc.spaceId, membership: vc.space.members[0]! };
}

export async function requireMessageAccess(userId: string, messageId: string) {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      channel: {
        include: {
          space: {
            include: {
              members: { where: { userId } },
            },
          },
        },
      },
    },
  });

  if (!message || message.channel.space.members.length === 0) {
    throw new ChatAccessError("Forbidden", "FORBIDDEN", 403);
  }

  return {
    message,
    channelId: message.channelId,
    spaceId: message.channel.spaceId,
    membership: message.channel.space.members[0]!,
  };
}
