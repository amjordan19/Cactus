"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { ago } from "@/lib/social-server";
import { loadReports, mod, setBlock, useSafety, type BlockedPerson, type Report } from "@/lib/safety";

const card = "rounded-card border border-border bg-surface";
const pill = "rounded-full border border-border px-4 py-2 text-sm font-semibold whitespace-nowrap hover:bg-surface-raised disabled:opacity-50";
const Empty = ({ text }: { text: string }) => <p className="rounded-card border border-dashed border-border-strong px-6 py-10 text-center text-sm text-muted">{text}</p>;

function PersonRow({ p, action, onAction }: { p: BlockedPerson; action: string; onAction: () => Promise<string | null> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <li className="px-4 py-3">
      <div className="flex items-center gap-3">
        <Link href={`/people/${p.handle}`} className="min-w-0 flex-1 hover:underline">
          <span className="block truncate text-sm font-semibold">{p.name}</span>
          <span className="block truncate text-xs text-muted">@{p.handle}</span>
        </Link>
        <button
          type="button"
          disabled={busy}
          className={pill}
          onClick={async () => {
            setBusy(true);
            setError((await onAction()) ?? "");
            setBusy(false);
          }}
        >
          {action}
        </button>
      </div>
      {error && <p className="mt-1 text-sm text-loss">{error}</p>}
    </li>
  );
}

/** People you've blocked, each with Unblock. */
export function BlockedPeople() {
  const { blocked } = useSafety();
  if (!blocked.length) return <Empty text="You haven't blocked anyone." />;
  return (
    <ul className={cn(card, "divide-y divide-border")}>
      {blocked.map((p) => (
        <PersonRow key={p.id} p={p} action="Unblock" onAction={() => setBlock(p.id, false)} />
      ))}
    </ul>
  );
}

/** Moderators only: open reports to act on, and who's banned. */
export function ModReports() {
  const { moderator } = useSafety();
  const [data, setData] = useState<{ reports: Report[]; banned: BlockedPerson[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = async () => setData(await loadReports());
  useEffect(() => {
    if (moderator) void loadReports().then(setData);
  }, [moderator]);
  if (!moderator) return <Empty text="Only moderators can see reports." />;
  if (!data) return <p className="py-10 text-center text-sm text-muted">Loading…</p>;
  const act = async (run: () => Promise<string | null>) => {
    setBusy(true);
    setError((await run()) ?? "");
    await refresh();
    setBusy(false);
  };
  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-loss">{error}</p>}
      {data.reports.length ? (
        <ul className="space-y-3">
          {data.reports.map((r) => (
            <li key={r.id} className={cn(card, "p-4")}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 truncate text-sm font-semibold">{r.reason}</p>
                <span className="shrink-0 text-xs text-subtle">{ago(Date.parse(r.at))}</span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted">
                {r.kind.charAt(0).toUpperCase() + r.kind.slice(1)}
                {r.person && (
                  <>
                    {" by "}
                    <Link href={`/people/${r.person.handle}`} className="font-medium text-foreground hover:underline">
                      @{r.person.handle}
                    </Link>
                  </>
                )}
                {r.by && `, reported by @${r.by}`}
              </p>
              <p className="mt-3 rounded-xl bg-surface-raised px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap">{r.copy || "(no words)"}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 [&>*]:px-3">
                {r.post && (
                  <Link href={`/social/post/${r.post}`} className={pill}>
                    Open
                  </Link>
                )}
                <button type="button" disabled={busy} className={pill} onClick={() => act(() => mod.dismiss(r.id))}>
                  Dismiss
                </button>
                <button type="button" disabled={busy} className={cn(pill, "text-loss")} onClick={() => act(() => mod.remove(r.kind, r.target))}>
                  {r.kind === "person" ? "Clear name and photo" : r.kind === "club" ? "Clear name and info" : "Remove"}
                </button>
                {r.person && (
                  <button type="button" disabled={busy} className={cn(pill, "text-loss")} onClick={() => act(() => mod.ban(r.person!.id, true))}>
                    Ban
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty text="No open reports." />
      )}
      {data.banned.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Banned</h3>
          <ul className={cn(card, "divide-y divide-border")}>
            {data.banned.map((p) => (
              <PersonRow
                key={p.id}
                p={p}
                action="Unban"
                onAction={async () => {
                  const e = await mod.ban(p.id, false);
                  await refresh();
                  return e;
                }}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
