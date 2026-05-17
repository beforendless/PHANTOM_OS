import type { UserRole } from "@prisma/client";
import Link from "next/link";

import { AvatarCircle } from "@/components/shell/AvatarCircle";
import { LogoutButton } from "@/components/shell/LogoutButton";
import { PhantomShellHud } from "@/components/shell/PhantomShellHud";
import { canIssuePlatformInvites } from "@/lib/permissions";

export function Topbar({
  username,
  displayName,
  role,
  email,
  userId,
  avatarUrl,
  accentColor,
  customStatus,
}: {
  username: string;
  displayName: string;
  role: UserRole;
  email: string | null;
  userId?: string;
  avatarUrl: string | null;
  accentColor: string;
  customStatus: string | null;
}) {
  const canIssue = canIssuePlatformInvites(role);
  const handleTail = `@${username}` + (email ? ` · ${email}` : " · hardened drop");

  const navHover =
    accentColor === "cyan"
      ? "hover:text-phantom-cyan"
      : accentColor === "signal"
        ? "hover:text-phantom-signal"
        : "hover:text-phantom-violet-soft";

  const statusLine =
    accentColor === "cyan"
      ? "text-phantom-cyan/90"
      : accentColor === "signal"
        ? "text-phantom-signal/90"
        : "text-phantom-violet-soft/95";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/5 bg-phantom-obsidian/80 px-8 backdrop-blur-xl">
      <div className="flex items-center gap-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-phantom-cyan/80">Runtime</p>
          <h1 className="text-sm font-medium text-white">PHANTOM OS</h1>
        </div>
        <nav className="hidden items-center gap-4 md:flex">
          <Link
            href="/profile"
            className={`text-[11px] uppercase tracking-[0.25em] text-zinc-500 transition ${navHover}`}
          >
            Profile
          </Link>
          <Link
            href="/settings"
            className={`text-[11px] uppercase tracking-[0.25em] text-zinc-500 transition ${navHover}`}
          >
            Settings
          </Link>
          {canIssue ? (
            <Link
              href="/admin"
              className="text-[11px] uppercase tracking-[0.25em] text-phantom-violet-soft shadow-[0_0_18px_rgba(146,138,255,0.35)] transition hover:text-white"
            >
              Command
            </Link>
          ) : null}
        </nav>
      </div>
      <div className="flex min-w-0 items-center gap-5">
        {userId ? <PhantomShellHud userId={userId} /> : null}
        <Link
          href="/profile"
          className="group flex max-w-[260px] shrink-0 items-center gap-3 rounded-2xl border border-transparent px-2 py-1 transition hover:border-white/10 hover:bg-white/5"
        >
          <AvatarCircle src={avatarUrl} username={username} size={40} />
          <div className="min-w-0 text-right leading-tight">
            <p className="truncate text-sm font-medium text-zinc-100">{displayName}</p>
            {customStatus?.trim()?.length ? (
              <p className={`truncate text-[11px] ${statusLine}`}>{customStatus.trim()}</p>
            ) : null}
            <p className="truncate text-[10px] text-zinc-600">
              {role.toLowerCase()} · {handleTail}
            </p>
          </div>
        </Link>
        <LogoutButton />
      </div>
    </header>
  );
}
