"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { signIn } from "@/lib/session";

const field =
  "h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-[15px] outline-none transition-colors placeholder:text-subtle focus:border-accent";

/**
 * Sign in, or switch to creating an account. Front end only for now: any
 * email and password work, and only your name and email are kept, on this
 * device. The password is never saved.
 */
export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "up" && !name.trim()) return setError("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email.");
    if (password.length < (mode === "up" ? 8 : 1)) return setError(mode === "up" ? "Use at least 8 characters." : "Enter your password.");
    const fallback = email.trim().split("@")[0];
    signIn({ name: name.trim() || fallback, email: email.trim() });
    // New accounts go on to redeem their paper money.
    router.replace(mode === "up" ? "/redeem" : "/individual");
  };

  const swap = () => {
    setMode(mode === "in" ? "up" : "in");
    setError("");
  };

  return (
    <div>
      <div className="lg:hidden">
        <span className="flex items-center gap-2.5">
          <LogoMark className="h-10" />
          <span className="text-2xl font-semibold tracking-tight">Cactus</span>
        </span>
        <p className="mt-4 text-[15px] leading-snug font-medium text-balance text-muted">Money doesn&apos;t grow on trees, it grows on Cactus.</p>
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight lg:mt-0">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-1 text-sm text-muted">{mode === "in" ? "Sign in to see your clubs." : "Start paper trading with friends."}</p>

      <form onSubmit={submit} noValidate className="mt-7 space-y-3">
        {mode === "up" && (
          <input className={field} placeholder="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        )}
        <input
          className={field}
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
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
        {error && <p className="text-sm text-loss">{error}</p>}
        <Button type="submit" className="h-11 w-full text-[15px] font-semibold">
          {mode === "in" ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "in" ? "New to Cactus? " : "Already have an account? "}
        <button type="button" onClick={swap} className="font-semibold text-foreground hover:underline">
          {mode === "in" ? "Create an account" : "Sign in"}
        </button>
      </p>
      <p className="mt-10 rounded-lg bg-surface-raised px-3.5 py-2.5 text-xs text-muted">
        Preview: accounts aren&apos;t connected yet, so any email and password work. Your password isn&apos;t saved.
      </p>
    </div>
  );
}
