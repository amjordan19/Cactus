"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Your own line in a chat that you can delete: tap the message to show
 * Delete, then tap Delete to remove it for everyone.
 */
export function MyDeletableLine({ children, time, onDelete }: { children: React.ReactNode; time: string; onDelete: () => void | Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <li className={cn("flex justify-end pt-3 transition-opacity", busy && "opacity-40")}>
      <div className="flex max-w-[78%] flex-col items-end gap-1">
        {/* A div, not a button: a shared post inside is a link. */}
        <div
          role="button"
          tabIndex={0}
          aria-expanded={open}
          aria-label="Message options"
          onClick={(e) => {
            // Links inside (a shared post) still open; tapping the bubble shows Delete.
            if ((e.target as HTMLElement).closest("a")) return;
            setOpen((o) => !o);
          }}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
            e.preventDefault();
            setOpen((o) => !o);
          }}
          className="flex cursor-pointer flex-col items-end gap-1 rounded-2xl text-right outline-none focus-visible:ring-2 focus-visible:ring-border-strong"
        >
          {children}
        </div>
        {open ? (
          <div className="mr-1 flex items-center gap-1">
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-2.5 py-1 text-xs font-medium text-muted hover:bg-surface-raised">
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onDelete();
                setBusy(false);
                setOpen(false);
              }}
              className="flex items-center gap-1 rounded-full bg-loss/10 px-2.5 py-1 text-xs font-semibold text-loss hover:bg-loss/15"
            >
              <Trash2 className="size-3.5" /> Delete for everyone
            </button>
          </div>
        ) : (
          <p className="mr-1 text-[11px] text-subtle">{time}</p>
        )}
      </div>
    </li>
  );
}
