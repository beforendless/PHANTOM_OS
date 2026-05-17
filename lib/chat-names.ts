import { displayHandle } from "@/lib/me-display";

import type { ChatAuthor, ChatReaction, ChatReplyRef } from "@/lib/chat-types";

export function replyAuthorLabel(author: ChatReplyRef["author"]) {
  return displayHandle({ displayName: author.displayName, username: author.username });
}

export function reactionUserLabel(user: ChatReaction["user"]) {
  return displayHandle({ displayName: user.displayName, username: user.username });
}

export function chatAuthorLabel(author: Pick<ChatAuthor, "username" | "displayName">) {
  return displayHandle({ displayName: author.displayName, username: author.username });
}
