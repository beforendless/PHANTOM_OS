import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { AppShell } from "@/components/shell/AppShell";
import { requireUser } from "@/lib/auth";
import { displayHandle } from "@/lib/me-display";

export default async function AppHomePage() {
  const user = await requireUser();

  const label = displayHandle({ displayName: user.displayName, username: user.username });

  return (
    <AppShell
      username={user.username}
      displayName={label}
      role={user.role}
      email={user.email}
      userId={user.id}
      avatarUrl={user.avatarUrl}
      accentColor={user.accentColor}
      reducedMotion={user.reducedMotion}
      compactUi={user.compactUi}
      customStatus={user.customStatus}
    >
      <ChatWorkspace userId={user.id} displayName={label} />
    </AppShell>
  );
}
