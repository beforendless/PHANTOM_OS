import type { UserRole } from "@prisma/client";



import { Sidebar } from "@/components/shell/Sidebar";

import { Topbar } from "@/components/shell/Topbar";



export function AppShell({

  children,

  username,

  displayName,

  role,

  email,

  userId,

  avatarUrl,

  accentColor,

  reducedMotion,

  compactUi,

  customStatus,

}: {

  children: React.ReactNode;

  username: string;

  displayName: string;

  role: UserRole;

  email: string | null;

  userId?: string;

  avatarUrl?: string | null;

  accentColor?: string;

  reducedMotion?: boolean;

  compactUi?: boolean;

  customStatus?: string | null;

}) {

  const accent = accentColor ?? "violet";

  return (

    <div

      className={`phantom-glow phantom-grid relative flex min-h-screen ${compactUi ? "density-compact" : ""} ${reducedMotion ? "phantom-motion-soft" : ""}`}

      data-accent={accent}

      data-density={compactUi ? "compact" : "cozy"}

    >

      <div className="pointer-events-none absolute inset-0 bg-noise opacity-25" />

      <Sidebar accent={accent} />

      <div className="relative z-10 flex min-h-screen flex-1 flex-col">

        <Topbar

          username={username}

          displayName={displayName}

          role={role}

          email={email}

          userId={userId}

          avatarUrl={avatarUrl ?? null}

          accentColor={accent}

          customStatus={customStatus ?? null}

        />

        <main

          className={`flex min-h-0 flex-1 flex-col overflow-hidden ${compactUi ? "px-4 py-3" : "px-6 py-4"}`.trim()}

        >

          {children}

        </main>

      </div>

    </div>

  );

}


