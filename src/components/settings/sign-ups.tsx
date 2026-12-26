"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { ago } from "@/lib/social-server";
import { loadSignUps, removeSignUp, useSafety, type SignUpRow } from "@/lib/safety";

const pill = "rounded-full border border-border px-4 py-2 text-sm font-semibold whitespace-nowrap hover:bg-surface-raised disabled:opacity-50";
const Empty = ({ text }: { text: string }) => <p className="rounded-card border border-dashed border-border-strong px-6 py-10 text-center text-sm text-muted">{text}</p>;

function Row({ row, onRemove }: { row: SignUpRow; onRemove: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <li className="px-4 py-3">
      <button type="button" aria-expanded={asking} onClick={() => setAsking(!asking)} className="block w-full text-left">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 text-sm font-semibold break-all">{row.email}</span>
          <span className="shrink-0 text-xs text-subtle">{ago(Date.parse(row.at))}</span>
        </span>
        {row.invited_by && <span className="mt-0.5 block text-xs break-all text-muted">Invited by {row.invited_by}</span>}
        {row.brought > 0 && <span className="mt-0.5 block text-xs text-muted">Brought {row.brought === 1 ? "1 friend" : `${row.brought} friends`}</span>}
      </button>
      {asking && (
        <button
          type="button"
          disabled={busy}
          className={cn(pill, "mt-3 text-loss")}
          onClick={async () => {
            setBusy(true);
            await onRemove();
            setBusy(false);
          }}
        >
          Remove from the list
        </button>
      )}
    </li>
  );
}

/** Moderators only: who signed up for the test on the website. */
export function ModSignUps() {
  const { moderator } = useSafety();
  const [rows, setRows] = useState<SignUpRow[] | null>();
  const [note, setNote] = useState("");
  useEffect(() => {
    if (moderator) void loadSignUps().then(setRows);
  }, [moderator]);
  if (!moderator) return <Empty text="Only moderators can see sign-ups." />;
  if (rows === undefined) return <p className="py-10 text-center text-sm text-muted">Loading…</p>;
  if (rows === null) return <Empty text="Couldn't load the list. Try again in a minute." />;
  if (!rows.length) return <Empty text="Nobody has signed up yet." />;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">{rows.length === 1 ? "1 person" : `${rows.length} people`}</p>
        <button
          type="button"
          className={pill}
          onClick={() =>
            navigator.clipboard.writeText(rows.map((r) => r.email).join(", ")).then(
              () => setNote("Copied."),
              () => setNote("Copying didn't work."),
            )
          }
        >
          Copy all emails
        </button>
      </div>
      {note && (
        <p role="status" className="text-sm text-muted">
          {note}
        </p>
      )}
      <ul className="divide-y divide-border rounded-card border border-border bg-surface">
        {rows.map((r) => (
          <Row
            key={r.id}
            row={r}
            onRemove={async () => {
              const error = await removeSignUp(r.id);
              setNote(error ?? `Removed ${r.email}.`);
              if (!error) setRows(rows.filter((x) => x.id !== r.id));
            }}
          />
        ))}
      </ul>
    </div>
  );
}
