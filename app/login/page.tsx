import { LoginForm } from "@/components/shell/LoginForm";

export default function LoginPage() {
  return (
    <div className="phantom-glow phantom-grid relative flex min-h-screen items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 bg-noise opacity-[0.35]" />
      <div className="phantom-nodule relative w-full max-w-md rounded-3xl border border-white/10 bg-phantom-graphite/90 p-10 backdrop-blur-xl">
        <div className="mb-10 space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.35em] text-phantom-cyan/80">
            Private runtime
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white">PHANTOM OS</h1>
          <p className="text-sm leading-relaxed text-zinc-400">
            Invite-only access. Encrypted session. Desktop shell.
          </p>
        </div>
        <LoginForm />
        <p className="mt-8 text-center text-xs text-zinc-500">
          Need relic access?{" "}
          <a href="/register" className="text-phantom-cyan/90 hover:text-phantom-cyan">
            Initialize identity
          </a>
        </p>
      </div>
    </div>
  );
}
