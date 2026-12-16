"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Gift } from "lucide-react";
import { cn } from "@/lib/cn";
import { PAPER_AMOUNT, redeemCode, useLocalData } from "@/lib/local-store";
import { LogoMark } from "@/components/brand/logo";
import { Sheet } from "@/components/club/club-view";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Code box: a good code adds the paper money once; a second try or a bad code says why not. */
export function RedeemForm({ onDone }: { onDone?: () => void }) {
  const redeemed = useLocalData().redeemedAt;
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (redeemed && !msg)
    return (
      <div className="flex flex-col items-center py-2 text-center">
        <CheckCircle2 className="size-12 text-gain" />
        <p className="mt-3 text-lg font-semibold">You&apos;ve already redeemed your {usd.format(PAPER_AMOUNT)}</p>
        <p className="text-sm text-muted">One code per account. It&apos;s in your buying power.</p>
        {onDone && (
          <button type="button" onClick={onDone} className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground">
            Go to Home
          </button>
        )}
      </div>
    );
  if (redeemed && msg?.ok)
    return (
      <div className="flex flex-col items-center py-2 text-center">
        <CheckCircle2 className="size-12 text-gain" />
        <p className="mt-3 text-lg font-semibold">{usd.format(PAPER_AMOUNT)} added</p>
        <p className="text-sm text-muted">It&apos;s in your buying power. Paper money only.</p>
        {onDone && (
          <button type="button" onClick={onDone} className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground">
            Start investing
          </button>
        )}
      </div>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        const r = await redeemCode(code);
        setBusy(false);
        setMsg(
          r === "ok"
            ? { ok: true, text: "" }
            : r === "used"
              ? { ok: false, text: `You've already redeemed your ${usd.format(PAPER_AMOUNT)}.` }
              : r === "error"
                ? { ok: false, text: "Couldn't reach Cactus. Check your connection and try again." }
                : { ok: false, text: "That code isn't valid. Check it and try again." },
        );
      }}
    >
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setMsg(null);
          }}
          placeholder="Enter code"
          aria-label="Code"
          autoCapitalize="characters"
          autoComplete="off"
          className={cn(
            "h-12 min-w-0 flex-1 rounded-xl border bg-surface px-4 font-mono text-lg tracking-[0.15em] uppercase outline-none focus:border-accent",
            msg && !msg.ok ? "border-loss" : "border-border",
          )}
        />
        <button type="submit" disabled={!code.trim() || busy} className="rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground disabled:opacity-40">
          Redeem
        </button>
      </div>
      {msg && !msg.ok && <p className="mt-2 text-sm text-loss">{msg.text}</p>}
      <p className="mt-3 text-xs text-subtle">One code per account, for {usd.format(PAPER_AMOUNT)} in paper money. No real money is involved.</p>
    </form>
  );
}

/** "Redeem code" button that opens the code box in a sheet. Shows nothing once redeemed. */
export function RedeemButton({ className }: { className?: string }) {
  const redeemed = useLocalData().redeemedAt;
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  if (redeemed && !open) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setShown(true);
        }}
        className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground", className)}
      >
        <Gift className="size-3.5" /> Redeem code
      </button>
      {open && shown && (
        <Sheet title={`Get ${usd.format(PAPER_AMOUNT)} in paper money`} onClose={() => setOpen(false)}>
          <RedeemForm onDone={() => setOpen(false)} />
        </Sheet>
      )}
    </>
  );
}

/** Right after creating an account: redeem now or skip. */
export function RedeemScreen() {
  const router = useRouter();
  const redeemed = useLocalData().redeemedAt;
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <LogoMark className="h-10 self-start" />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Get your {usd.format(PAPER_AMOUNT)}</h1>
      <p className="mt-1 mb-7 text-sm text-muted">Enter the code you were given to fund your paper account. You can trade with it right away.</p>
      <RedeemForm onDone={() => router.replace("/individual")} />
      {!redeemed && (
        <Link href="/individual" className="mt-8 text-center text-sm font-semibold text-muted hover:text-foreground">
          Skip for now
        </Link>
      )}
    </div>
  );
}

/** Paper money status for Settings: redeemed, or the button to redeem. */
export function RedeemStatus() {
  const redeemed = useLocalData().redeemedAt;
  return (
    <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-1 lg:px-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">Paper money</p>
        <p className="text-xs text-subtle">
          {redeemed
            ? `${usd.format(PAPER_AMOUNT)} redeemed ${new Date(redeemed).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
            : "Not redeemed yet"}
        </p>
      </div>
      <RedeemButton />
    </div>
  );
}
