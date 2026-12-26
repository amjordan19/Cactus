"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { cn } from "@/lib/cn";
import { ago } from "@/lib/social-server";
import { deleteFeedback, loadFeedback, loadShot, setFeedbackDone, type FeedbackList, type FeedbackRow } from "@/lib/feedback";
import { useSafety } from "@/lib/safety";
import { Panel } from "@/components/feedback/panel";

const Empty = ({ text }: { text: string }) => <p className="rounded-card border border-dashed border-border-strong px-6 py-10 text-center text-sm text-muted">{text}</p>;

const tags = {
  broken: ["Broken", "bg-loss/10 text-loss"],
  idea: ["Idea", "bg-info/10 text-info"],
  website: ["Website", "bg-surface-raised text-muted"],
} as const;

function Tag({ kind }: { kind: FeedbackRow["kind"] }) {
  const [label, tone] = tags[kind];
  return <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold", tone)}>{label}</span>;
}

const who = (r: FeedbackRow) => r.name ?? r.email ?? "Someone on the website";
/** Website feedback already says so in its tag. */
const where = (r: FeedbackRow) => (r.kind === "website" ? "" : r.page);

/** Moderators only: what testers sent, new first, with a way to answer and tick it off. */
export function ModFeedback() {
  const { moderator } = useSafety();
  const [done, setDone] = useState(false);
  const [list, setList] = useState<FeedbackList | null>();
  const [open, setOpen] = useState<FeedbackRow | null>(null);
  const close = useCallback(() => setOpen(null), []);
  useEffect(() => {
    if (!moderator) return;
    let stale = false;
    void loadFeedback(done).then((l) => !stale && setList(l));
    return () => {
      stale = true;
    };
  }, [moderator, done]);
  if (!moderator) return <Empty text="Only moderators can see feedback." />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 rounded-full bg-surface-raised p-1">
        {[false, true].map((d) => (
          <button
            key={String(d)}
            type="button"
            aria-pressed={done === d}
            onClick={() => {
              if (d === done) return;
              setList(undefined);
              setDone(d);
            }}
            className={cn("min-h-10 rounded-full text-sm font-semibold", done === d ? "bg-surface shadow-sm dark:bg-surface-hover" : "text-muted")}
          >
            {d ? "Done" : "New"}
            {list && ` (${d ? list.done : list.new})`}
          </button>
        ))}
      </div>
      {list === undefined ? (
        <p className="py-10 text-center text-sm text-muted">Loading…</p>
      ) : list === null ? (
        <Empty text="Couldn't load the list. Try again in a minute." />
      ) : !list.rows.length ? (
        <Empty text={done ? "Nothing done yet." : "No new feedback."} />
      ) : (
        <ul className="space-y-3">
          {list.rows.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => setOpen(r)} className="flex w-full gap-3.5 rounded-card border border-border bg-surface p-4 text-left hover:bg-surface-raised/60">
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="flex items-baseline gap-2 text-sm">
                    <span className="truncate font-semibold">{who(r)}</span>
                    <span className="shrink-0 text-muted">{ago(Date.parse(r.at))}</span>
                  </span>
                  <span className="line-clamp-4 text-[15px] leading-snug break-words whitespace-pre-line">{r.body}</span>
                  <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
                    <Tag kind={r.kind} />
                    <span className="truncate">{where(r)}</span>
                  </span>
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.thumb && <img src={r.thumb} alt="Has a screenshot" className="max-h-24 w-[68px] shrink-0 self-start rounded-lg object-cover object-top ring-1 ring-border" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <Detail
          row={open}
          done={done}
          onClose={close}
          onGone={async () => {
            setOpen(null);
            setList(await loadFeedback(done));
          }}
        />
      )}
    </div>
  );
}

function Detail({ row, done, onClose, onGone }: { row: FeedbackRow; done: boolean; onClose: () => void; onGone: () => Promise<void> }) {
  const [shot, setShot] = useState(row.thumb);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let stale = false;
    if (row.thumb) void loadShot(row.id).then((full) => full && !stale && setShot(full));
    return () => {
      stale = true;
    };
  }, [row]);
  const act = async (run: () => Promise<string | null>) => {
    setBusy(true);
    setError("");
    const failed = await run();
    if (failed) setError(failed);
    else await onGone();
    setBusy(false);
  };
  const first = row.name?.split(" ")[0];
  const facts = [
    ["Page", where(row)],
    ["Device", row.device],
  ].filter(([, v]) => v);
  return (
    <Panel title="Feedback" onClose={onClose}>
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0">
            <span className="block truncate font-semibold">{who(row)}</span>
            <span className="block text-sm text-muted">{new Date(row.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
          </p>
          <Tag kind={row.kind} />
        </div>
        <p className="text-xl leading-snug font-medium tracking-[-0.015em] break-words whitespace-pre-wrap">{row.body}</p>
        {shot && (
          <div className="flex justify-center rounded-[22px] bg-surface-raised p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shot} alt="Screenshot" className="max-h-[60dvh] rounded-xl ring-1 ring-border-strong" />
          </div>
        )}
        {facts.length > 0 && (
          <dl className="divide-y divide-border text-[15px]">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">{k}</dt>
                <dd className="truncate font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto flex flex-col gap-2 pt-2">
          {error && (
            <p role="alert" className="text-center text-sm font-medium text-loss">
              {error}
            </p>
          )}
          <div className="flex gap-2.5">
            {row.email && (
              <a
                href={`mailto:${row.email}?subject=${encodeURIComponent("Your Cactus feedback")}`}
                className="flex min-h-13 min-w-0 flex-1 items-center justify-center gap-2 rounded-full border border-border-strong px-4 font-semibold hover:bg-surface-raised"
              >
                <Mail className="size-5 shrink-0" />
                <span className="truncate">Email {first ?? "them"}</span>
              </a>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => act(() => setFeedbackDone(row.id, !done))}
              className="min-h-13 flex-1 rounded-full bg-brand-green px-4 font-semibold whitespace-nowrap text-[#03031c] disabled:opacity-60"
            >
              {done ? "Move to new" : "Mark as done"}
            </button>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => (asking ? void act(() => deleteFeedback(row.id)) : setAsking(true))}
            className="min-h-11 text-sm font-medium text-loss disabled:opacity-60"
          >
            {asking ? "Tap again to delete for good" : "Delete"}
          </button>
        </div>
      </div>
    </Panel>
  );
}
