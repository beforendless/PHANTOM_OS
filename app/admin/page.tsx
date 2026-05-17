import { redirect } from "next/navigation";

import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AppShell } from "@/components/shell/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { displayHandle } from "@/lib/me-display";
import { requireAdmin } from "@/lib/permissions";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!requireAdmin(user)) redirect("/app");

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
      <div className="relative mx-auto max-w-[1400px] px-4 pb-16 pt-6 md:px-8">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(107,92,255,0.12),transparent_50%)]" />
        <header className="mb-10 border-b border-white/5 pb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.45em] text-phantom-cyan/80">
            Phase 6 · command
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-4xl">
            Administrator surface
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Graphite telemetry, vault indexing, lattice control. All mutations validate on the server and echo into the
            ledger.
          </p>
        </header>
        <AdminDashboard actorRole={user.role} />
      </div>
    </AppShell>
  );
}
