"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { loadLaunch, lock, openTrading, setFullAccess, type Launch } from "@/lib/launch";
import { useSafety } from "@/lib/safety";
import { useSession } from "@/lib/session";

const pill = "rounded-full border border-border px-4 py-2.5 text-sm font-semibold whitespace-nowrap hover:bg-surface-raised disabled:opacity-50";
const card = "rounded-card border border-border bg-surface p-4";
const input = "h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3.5 text-base outline-none focus:border-accent";
const Empty = ({ text }: { text: string }) => <p className="rounded-card border border-dashed border-border-strong px-6 py-10 text-center text-sm text-muted">{text}</p>;

/** A date as this device's clock shows it, for the date field. */
const local = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const when = (iso: string) => new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Moderators only: who waits, when trading opens, and who has the full app meanwhile. */
export function ModLaunch() {
  const { moderator } = useSafety();
  const me = useSession();
  const [launch, setLaunch] = useState<Launch | null>();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [handle, setHandle] = useState("");
  const load = () =>
    loadLaunch().then((l) => {
      setLaunch(l);
      setDate(l?.locked && l.opens_at ? local(l.opens_at) : "");
    });
  useEffect(() => {
    if (moderator) void load();
  }, [moderator]);

  const act = async (work: Promise<string | null>, done: string) => {
    setBusy(true);
    setNote("");
    const error = await work;
    if (!error) await load();
    setBusy(false);
    setSure(false);
    setNote(error ?? done);
  };

  if (!moderator) return <Empty text="Only moderators can change this." />;
  if (launch === undefined) return <p className="py-10 text-center text-sm text-muted">Loading…</p>;
  if (launch === null) return <Empty text="Couldn't load this. Try again in a minute." />;
  const { locked } = launch;
  const picked = date ? new Date(date) : null;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        You&apos;re signed in as <span className="font-semibold text-foreground">@{me?.handle}</span> ({me?.email}).
      </p>
      <section className={card}>
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-semibold">Waiting room</h3>
          <button
            type="button"
            role="switch"
            aria-checked={locked}
            aria-label="Waiting room"
            disabled={busy}
            onClick={() => (locked ? setSure(!sure) : void act(lock(null), "The waiting room is on."))}
            className={cn("flex h-8 w-[52px] shrink-0 items-center rounded-full p-1 transition-colors disabled:opacity-60", locked ? "bg-gain" : "bg-border-strong")}
          >
            <span className={cn("size-6 rounded-full bg-white shadow transition-transform", locked && "translate-x-5")} />
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">
          {locked ? `Everyone else can only use their club. ${launch.waiting === 1 ? "1 person is" : `${launch.waiting} people are`} waiting.` : "Trading is open to everyone."}
        </p>
        {sure && (
          <div className="mt-4 rounded-xl border border-border bg-background p-3.5">
            <p className="text-sm font-semibold">Open trading to everyone now?</p>
            <p className="mt-1 text-sm text-muted">Each person gets their $10,000 right away.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" className={cn(pill, "flex-1")} onClick={() => setSure(false)}>
                Cancel
              </button>
              <button type="button" disabled={busy} className="flex-1 rounded-full bg-accent py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-50" onClick={() => void act(openTrading(), "Trading is open.")}>
                Open trading
              </button>
            </div>
          </div>
        )}
      </section>
      {locked && (
        <section className={card}>
          <h3 className="font-semibold">Start date</h3>
          <p className="mt-1 text-sm text-muted">{launch.opens_at ? `Trading opens by itself ${when(launch.opens_at)}, and everyone gets their $10,000.` : "None yet. People see “Trading opens soon.”"}</p>
          <div className="mt-3 flex gap-2">
            <input type="datetime-local" aria-label="Start date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
            <button
              type="button"
              disabled={busy || !picked}
              className={pill}
              onClick={() => (picked!.getTime() < Date.now() ? setNote("Pick a time that hasn't passed.") : void act(lock(picked), "Start date saved."))}
            >
              Save
            </button>
          </div>
          {launch.opens_at && (
            <button type="button" disabled={busy} className="mt-3 text-sm font-semibold text-muted underline" onClick={() => void act(lock(null), "Start date removed.")}>
              Remove the date
            </button>
          )}
        </section>
      )}
      <section className={card}>
        <h3 className="font-semibold">Has the full app now</h3>
        <ul className="mt-2 divide-y divide-border">
          {launch.full_access.map((p) => (
            <li key={p.handle} className="flex min-h-12 items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">
                @{p.handle} {p.handle === me?.handle && <span className="text-muted">(you)</span>}
              </span>
              {!p.moderator && (
                <button type="button" disabled={busy} className="min-h-11 px-1 font-semibold text-loss" onClick={() => void act(setFullAccess(p.handle, false), `@${p.handle} waits like everyone else.`)}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const h = handle.trim().replace(/^@/, "").toLowerCase();
            if (h) void act(setFullAccess(h, true), `@${h} has the full app.`).then(() => setHandle(""));
          }}
        >
          <input aria-label="Username" placeholder="@username" autoCapitalize="none" autoCorrect="off" value={handle} onChange={(e) => setHandle(e.target.value)} className={input} />
          <button type="submit" disabled={busy || !handle.trim()} className={pill}>
            Let in
          </button>
        </form>
      </section>
      {note && (
        <p role="status" className="text-sm font-medium">
          {note}
        </p>
      )}
    </div>
  );
}
