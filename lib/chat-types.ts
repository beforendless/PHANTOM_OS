import type { UserRole } from "@prisma/client";

export type ChatAuthor = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
};
export type ChatReaction = {
  id: string;
  emoji: string;
  userId: string;
  user: { id: string; username: string; displayName: string | null };
};

export type ChatAttachment = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
};

export type ChatReplyRef = {
  id: string;
  content: string;
  authorId: string;
  author: { displayName: string | null; username: string };
};
export type ChatMessage = {
  id: string;
  channelId: string;
  authorId: string;
  content: string;
  replyToId: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  author: ChatAuthor;
  reactions: ChatReaction[];
  replyTo: ChatReplyRef | null;
  attachments: ChatAttachment[];
};

export type ChatChannel = {
  id: string;
  spaceId: string;
  name: string;
  description: string | null;
  position: number;
};

export type ChatVoiceChannel = {
  id: string;
  spaceId: string;
  name: string;
  position: number;
};

export type ChatSpace = {
  id: string;
  name: string;
  slug: string;
  viewerRole: UserRole;
  textChannels: ChatChannel[];
  voiceChannels: ChatVoiceChannel[];
};
