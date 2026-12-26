"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { backendOn, friendlyError, supabase } from "@/lib/backend";
import { LEGAL_VERSION } from "@/lib/legal";
import { refreshProfile, signIn } from "@/lib/session";
import { cameFromStart, homePath, takeInvite } from "@/lib/waiting";

const field =
  "h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-[15px] outline-none transition-colors placeholder:text-subtle focus:border-accent";

/**
 * Sign in, create an account, or get a password reset link. With the server
 * on, Supabase Auth checks everything (and asks for a two-factor code when
 * it's on). In the mockup any email and password work, and only your name and
 * email are kept on the device; the password is never saved.
 */
export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up" | "forgot" | "mfa" | "check">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [show, setShow] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const done = async (fresh: boolean) => {
    await refreshProfile();
    // New accounts go on to redeem their paper money.
    const home = homePath();
    router.replace(takeInvite() ?? (fresh && home === "/individual" ? "/redeem" : home));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (mode === "mfa") return verify();
    if (mode === "up" && !name.trim()) return setError("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email.");
    if (mode === "forgot") return sendReset();
    if (password.length < (mode === "up" ? 8 : 1)) return setError(mode === "up" ? "Use at least 8 characters." : "Enter your password.");
    if (mode === "up" && !agreed) return setError("Check the box to agree first.");
    if (!backendOn) {
      const fallback = email.trim().split("@")[0];
      signIn({ name: name.trim() || fallback, email: email.trim() });
      router.replace(mode === "up" ? "/redeem" : "/individual");
      return;
    }
    setBusy(true);
    try {
      const sb = supabase();
      if (mode === "up") {
        const { data, error } = await sb.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim(), terms: LEGAL_VERSION }, emailRedirectTo: `${location.origin}/welcome` },
        });
        if (error) return setError(friendlyError(error));
        // Email confirmation on: the account works once the link is opened.
        if (!data.session) return setMode("check");
        return await done(true);
      }
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return setError(friendlyError(error));
      const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
        setCode("");
        return setMode("mfa");
      }
      await done(false);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (code.length !== 6) return setError("Enter the 6-digit code.");
    setBusy(true);
    try {
      const sb = supabase();
      const { data: factors } = await sb.auth.mfa.listFactors();
      const factor = factors?.totp.find((f) => f.status === "verified");
      if (!factor) return await done(false);
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (error) return setError(friendlyError(error));
      await done(false);
    } finally {
      setBusy(false);
    }
  };

  const sendReset = async () => {
    if (!backendOn) return setNote("Accounts aren't connected in this preview, so there's no password to reset.");
    setBusy(true);
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/reset-password` });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    setNote(`If there's an account for ${email.trim()}, a reset link is on its way.`);
  };

  const swap = (to: "in" | "up" | "forgot") => {
    setMode(to);
    setError("");
    setNote("");
  };

  const title = { in: "Welcome back", up: "Create your account", forgot: "Reset your password", mfa: "Enter your code", check: "Check your email" }[mode];
  const sub = {
    in: "Sign in to see your clubs.",
    up: "Start paper trading with friends.",
    forgot: "We'll email you a reset link.",
    mfa: "Enter the 6-digit code from your authenticator app.",
    check: `We sent a link to ${email.trim()}. Open it to finish creating your account, then sign in.`,
  }[mode];

  return (
    <div>
      <div className="lg:hidden">
        <span className="flex items-center gap-2.5">
          <LogoMark className="h-10" />
          <span className="text-2xl font-semibold tracking-tight">Cactus</span>
        </span>
        <p className="mt-4 text-[15px] leading-snug font-medium text-balance text-muted">Money doesn&apos;t grow on trees, it grows on Cactus.</p>
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight lg:mt-0">{title}</h1>
      <p className="mt-1 text-sm text-muted">{sub}</p>

      {mode === "check" ? (
        <Button type="button" onClick={() => swap("in")} className="mt-7 h-11 w-full text-[15px] font-semibold">
          Back to sign in
        </Button>
      ) : (
        <form onSubmit={submit} noValidate className="mt-7 space-y-3">
          {mode === "up" && (
            <input className={field} placeholder="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          )}
          {mode === "mfa" ? (
            <input
              className={cn(field, "text-center font-mono text-lg tracking-[0.4em]")}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              aria-label="6-digit code"
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          ) : (
            <input
              className={field}
              type="email"
              placeholder="Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
          {(mode === "in" || mode === "up") && (
            <div className="relative">
              <input
                className={cn(field, "pr-11")}
                type={show ? "text" : "password"}
                placeholder="Password"
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-subtle hover:text-foreground"
              >
                {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
          )}
          {mode === "in" && (
            <div className="text-right">
              <button type="button" onClick={() => swap("forgot")} className="text-sm text-muted hover:text-foreground hover:underline">
                Forgot password?
              </button>
            </div>
          )}
          {mode === "up" && (
            <label className="flex cursor-pointer items-start gap-2.5 py-1 text-[13px] text-muted">
              <input type="checkbox" checked={agreed} onChange={(e) => (setAgreed(e.target.checked), setError(""))} className="mt-0.5 size-4 shrink-0 accent-accent" />
              <span>
                I&apos;m 18+ and accept the{" "}
                <Link href="/terms" target="_blank" className="font-medium text-foreground underline underline-offset-2">Terms</Link> &amp;{" "}
                <Link href="/privacy" target="_blank" className="font-medium text-foreground underline underline-offset-2">Privacy Policy</Link>.
              </span>
            </label>
          )}
          {error && <p className="text-sm text-loss">{error}</p>}
          {note && <p role="status" className="text-sm text-gain">{note}</p>}
          <Button type="submit" disabled={busy} className="h-11 w-full text-[15px] font-semibold">
            {busy ? "One moment…" : { in: "Sign in", up: "Create account", forgot: "Send reset link", mfa: "Verify" }[mode]}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "up" ? "Already have an account? " : mode === "in" ? "New to Cactus? " : ""}
        <button type="button" onClick={() => (mode === "in" && cameFromStart() ? router.push("/start") : swap(mode === "in" ? "up" : "in"))} className="font-semibold text-foreground hover:underline">
          {mode === "in" ? "Create an account" : mode === "up" ? "Sign in" : "Back to sign in"}
        </button>
      </p>
      <p className="mt-10 rounded-lg bg-surface-raised px-3.5 py-2.5 text-xs text-muted">Paper money only. We never ask for bank details.</p>
      <p className="mt-4 flex justify-center gap-4 text-xs text-subtle">
        <Link href="/terms" className="hover:text-foreground hover:underline">Terms</Link>
        <Link href="/privacy" className="hover:text-foreground hover:underline">Privacy</Link>
      </p>
    </div>
  );
}
