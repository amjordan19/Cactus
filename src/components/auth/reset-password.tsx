"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { backendOn, friendlyError, supabase } from "@/lib/backend";
import { refreshProfile } from "@/lib/session";
import { go, homePath } from "@/lib/waiting";

const field =
  "h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-[15px] outline-none transition-colors placeholder:text-subtle focus:border-accent";

/**
 * Opened from the reset email: the link signs you in for this one purpose,
 * then you pick a new password.
 */
export function ResetPassword() {
  const router = useRouter();
  const [ready, setReady] = useState<"wait" | "yes" | "no">(backendOn ? "wait" : "no");
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!backendOn) return;
    const sb = supabase();
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "INITIAL_SESSION" || event === "SIGNED_IN")) setReady("yes");
    });
    // A link that's expired or already used never signs in.
    const t = setTimeout(() => setReady((r) => (r === "wait" ? "no" : r)), 4000);
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);

  return (
    <div>
      <LogoMark className="h-10" />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Pick a new password</h1>
      {ready === "no" ? (
        <>
          <p className="mt-2 text-sm text-muted">This link expired. Get a new one from sign in.</p>
          <Button type="button" onClick={() => router.replace("/login")} className="mt-6 h-11 w-full text-[15px] font-semibold">
            Go to sign in
          </Button>
        </>
      ) : (
        <form
          noValidate
          className="mt-6 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pw.length < 8) return setError("Use at least 8 characters.");
            if (pw !== again) return setError("The passwords don't match.");
            setBusy(true);
            const { error } = await supabase().auth.updateUser({ password: pw });
            setBusy(false);
            if (error) return setError(friendlyError(error));
            await refreshProfile();
            go(router, homePath());
          }}
        >
          <input className={field} type="password" autoComplete="new-password" placeholder="New password (8+ characters)" aria-label="New password" value={pw} onChange={(e) => (setPw(e.target.value), setError(""))} />
          <input className={field} type="password" autoComplete="new-password" placeholder="New password again" aria-label="New password again" value={again} onChange={(e) => (setAgain(e.target.value), setError(""))} />
          {error && <p className="text-sm text-loss">{error}</p>}
          <Button type="submit" disabled={busy || ready !== "yes"} className="h-11 w-full text-[15px] font-semibold">
            {ready === "wait" ? "Checking link…" : busy ? "Saving…" : "Save password"}
          </Button>
        </form>
      )}
    </div>
  );
}
