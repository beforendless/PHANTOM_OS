import Link from "next/link";

import { RegisterForm } from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <div className="phantom-glow phantom-grid relative flex min-h-screen items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 bg-noise opacity-[0.35]" />
      <div className="relative w-full max-w-lg rounded-[32px] border border-white/10 bg-phantom-graphite/90 p-10 shadow-[0_0_80px_rgba(124,109,255,0.35)] backdrop-blur-2xl">
        <p className="text-[11px] font-medium uppercase tracking-[0.38em] text-phantom-cyan/85">Phantom lattice</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white">Surface identity</h1>
        <p className="mt-3 max-w-xl text-sm text-zinc-400">
          Private relays only redeem with a sanctioned relic issued by ADMIN / OWNER. No storefronts. No catalogs.
        </p>
        <div className="mt-10">
          <RegisterForm />
        </div>
        <p className="mt-8 text-center text-xs text-zinc-600">
          <Link href="/login" className="text-zinc-500 hover:text-phantom-cyan">
            Return to veil
          </Link>
        </p>
      </div>
    </div>
  );
}
