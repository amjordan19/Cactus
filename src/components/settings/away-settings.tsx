"use client";

import { useState, useSyncExternalStore } from "react";
import { Plane, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { money, useMoney } from "@/lib/club-server";
import { useNow } from "@/lib/vote-sim";

/*
 * Away (the clubs' Away mode). Switch it on now, or set hours ahead of time.
 * While you're away, votes in your clubs don't wait on you, unless you vote
 * anyway. Clubs that turned Away mode off still count you.
 */

// iPhone Safari draws date inputs its own way (centered, shrinking when
// empty, wider than their box): these keep them the same as other fields.
const field =
  "block h-11 w-full min-w-0 max-w-full appearance-none rounded-xl border border-border bg-surface px-3.5 text-left text-[15px] leading-[2.75rem] text-foreground outline-none focus:border-accent [&::-webkit-date-and-time-value]:text-left [&::-webkit-date-and-time-value]:leading-[2.75rem]";
const HOUR = 3_600_000;
const QUARTER = 15 * 60_000;
/** Switched on with no end: stored as ending in 2100. */
const untilOff = (iso: string) => new Date(iso).getFullYear() >= 2100;

/** "2026-12-18T09:00" for a datetime-local input, in your time zone. */
function local(t: number) {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const when = (t: number) =>
  new Date(t).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function AwaySettings() {
  const state = useMoney();
  const now = useNow();
  const live = useSyncExternalStore(
    () => () => {},
    () => money.live(),
    () => false,
  );
  // Suggested start: the next quarter hour.
  const earliest = now ? Math.ceil(now / QUARTER) * QUARTER : 0;
  const [startIn, setStart] = useState("");
  const [endIn, setEnd] = useState("");
  const start = startIn || (earliest ? local(earliest) : "");
  const end = endIn || (earliest ? local(earliest + 8 * HOUR) : "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!now) return <div className="h-64 animate-pulse rounded-card bg-surface-raised" />;
  if (!live)
    return (
      <p className="rounded-card border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
        Sign in to set away hours.
      </p>
    );

  const awayNow = state.away.some((a) => a.user_id === state.me && Date.parse(a.starts_at) <= now && Date.parse(a.ends_at) > now);
  const mine = state.away
    .filter((a) => a.user_id === state.me && Date.parse(a.ends_at) > now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));

  return (
    <div className="space-y-6">
      <section className="flex items-center gap-4 rounded-card border border-border bg-surface p-4 sm:p-5">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">Away</h3>
          <p className="mt-0.5 text-xs text-subtle">
            {awayNow
              ? "You're away. Votes in your clubs don't wait on you, but you can still vote."
              : "Switch on while you're away. Votes in your clubs won't wait on you."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={awayNow}
          aria-label="Away"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = awayNow ? await money.comeBack() : await money.goAway();
            setBusy(false);
            setMsg(r.error ? { ok: false, text: r.error } : null);
          }}
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60",
            awayNow ? "bg-gain" : "bg-border-strong",
          )}
        >
          <span className={cn("absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform", awayNow && "translate-x-5")} />
        </button>
      </section>

      <section className="rounded-card border border-border bg-surface p-4 sm:p-5">
        <h3 className="text-sm font-semibold">Set away hours</h3>
        <p className="mt-0.5 text-xs text-subtle">For a trip or a busy day. Away switches on and off by itself at these times.</p>
        <form
          className="mt-3 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const s = new Date(start);
            const t = new Date(end);
            if (Number.isNaN(s.getTime()) || Number.isNaN(t.getTime())) return setMsg({ ok: false, text: "Pick a start and an end." });
            if (t <= s) return setMsg({ ok: false, text: "The end has to be after the start." });
            setBusy(true);
            const r = await money.setAway(s, t);
            setBusy(false);
            setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: `Away ${when(s.getTime())} to ${when(t.getTime())}.` });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block min-w-0 text-sm">
              <span className="mb-1 block text-muted">From</span>
              <input type="datetime-local" value={start} min={earliest ? local(earliest - QUARTER) : undefined} onChange={(e) => setStart(e.target.value)} className={field} />
            </label>
            <label className="block min-w-0 text-sm">
              <span className="mb-1 block text-muted">Until</span>
              <input type="datetime-local" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className={field} />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition hover:brightness-110 disabled:opacity-40"
          >
            Add
          </button>
          {msg && <p className={msg.ok ? "text-sm text-gain" : "text-sm text-loss"}>{msg.text}</p>}
        </form>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Your away hours</h3>
        {mine.length ? (
          <ul className="divide-y divide-border rounded-card border border-border bg-surface">
            {mine.map((a) => {
              const s = Date.parse(a.starts_at);
              const going = s <= now;
              return (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="icon-chip size-8 rounded-[10px]">
                    <Plane className="size-4" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    {untilOff(a.ends_at) ? `Since ${when(s)}, until you switch it off` : `${when(s)} to ${when(Date.parse(a.ends_at))}`}
                    {going && <span className="ml-2 text-xs font-semibold text-gain">Away now</span>}
                  </span>
                  <button
                    type="button"
                    onClick={() => void money.cancelAway(a.id)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-foreground"
                  >
                    <X className="size-4" />
                    {going ? "End now" : "Remove"}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-card border border-dashed border-border px-5 py-6 text-center text-sm text-muted">No away hours set.</p>
        )}
      </section>
    </div>
  );
}
