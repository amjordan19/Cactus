"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * A quiet Delete action for your own post or comment. The first tap asks
 * "Delete?" in place; the second deletes.
 */
export function ConfirmDelete({ what, onDelete, small, className }: { what: "post" | "comment"; onDelete: () => void; small?: boolean; className?: string }) {
  const [asking, setAsking] = useState(false);
  const pad = small ? "px-2 py-1" : "px-2.5 py-1.5";
  const icon = small ? "size-3.5" : "size-4";
  if (!asking)
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={`Delete ${what}`}
        className={cn("inline-flex items-center gap-1.5 rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground", pad, className)}
      >
        <Trash2 className={icon} />
      </button>
    );
  return (
    <span data-keep className={cn("inline-flex items-center gap-1", className)}>
      <span className="pl-1 whitespace-nowrap text-muted">Delete {what}?</span>
      <button type="button" onClick={() => setAsking(false)} className={cn("rounded-full text-muted hover:bg-surface-raised hover:text-foreground", pad)}>
        Cancel
      </button>
      <button type="button" onClick={onDelete} className={cn("rounded-full bg-loss/10 text-loss hover:bg-loss/15", pad)}>
        Delete
      </button>
    </span>
  );
}
