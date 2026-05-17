"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          displayName,
          password,
          inviteCode,
          ...(email.trim() ? { email: email.trim() } : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        setError(json.error?.message ?? "Registration blocked");
        return;
      }
      router.push("/app");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <div className="space-y-4">
        <Input
          label="Username"
          autoComplete="username"
          value={username}
          onChange={(ev) => setUsername(ev.target.value)}
          placeholder="silent_ops"
          hint="3–64 chars · letters, digits, ._- only"
        />
        <Input
          label="Display name"
          autoComplete="nickname"
          value={displayName}
          onChange={(ev) => setDisplayName(ev.target.value)}
          placeholder="Surface label"
          hint="Optional — defaults to username"
        />
        <Input
          label="Recovery email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(ev) => setEmail(ev.target.value)}
          placeholder="optional@domain"
        />
        <Input
          label="Passphrase"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(ev) => setPassword(ev.target.value)}
          placeholder="min · 10 characters"
        />
        <Input
          label="Invite relic"
          value={inviteCode}
          onChange={(ev) => setInviteCode(ev.target.value)}
          placeholder="CORE-ALPHA-GRID-01"
          hint="Required — issued by ADMIN / OWNER only"
        />
      </div>
      {error ? (
        <p className="text-sm text-phantom-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Provisioning…" : "Initialize identity"}
      </Button>
      <p className="text-center text-xs text-zinc-500">
        <Link href="/login" className="text-phantom-cyan/80 hover:text-phantom-cyan">
          Back to login
        </Link>
      </p>
    </form>
  );
}
