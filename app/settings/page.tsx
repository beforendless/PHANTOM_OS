import { SettingsClient } from "@/components/settings/SettingsClient";
import { AppShell } from "@/components/shell/AppShell";
import { requireUser } from "@/lib/auth";
import { displayHandle } from "@/lib/me-display";
import { loadMeWithSessions } from "@/lib/me-load";

export default async function SettingsPage() {
  const sessionUser = await requireUser();
  const { user, sessions } = await loadMeWithSessions(sessionUser.id);

  return (
    <AppShell
      username={user.username}
      displayName={displayHandle({ displayName: user.displayName, username: user.username })}
      role={sessionUser.role}
      email={user.email}
      userId={user.id}
      avatarUrl={user.avatarUrl}
      accentColor={user.accentColor}
      reducedMotion={user.reducedMotion}
      compactUi={user.compactUi}
      customStatus={user.customStatus}
    >
      <div className="pb-24">
        <header className="mb-12 max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-phantom-cyan/85">Citadel forge</p>
          <h1 className="mt-5 text-3xl font-semibold text-white">Operator preferences</h1>
          <p className="mt-4 max-w-xl text-sm text-zinc-400">
            Calibrated for production — every mutation validates server-side before etching Postgres.
          </p>
        </header>
        <SettingsClient user={user} sessions={sessions} />
      </div>
    </AppShell>
  );
}
