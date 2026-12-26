"use client";

import { useCallback, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { backendOn } from "@/lib/backend";
import { pageName, readShot, sendFeedback, type FeedbackKind, type Shot } from "@/lib/feedback";
import { Panel } from "./panel";

const kinds: [FeedbackKind, string, string][] = [
  ["broken", "Something’s broken", "What happened?"],
  ["idea", "I have an idea", "What would you like to see?"],
];
const big = "flex min-h-14 w-full items-center justify-center rounded-full bg-brand-green text-lg font-semibold text-[#03031c] disabled:opacity-60";

/** Opens the feedback form from any screen in the app. */
export function FeedbackButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (!backendOn) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("flex min-h-11 items-center", className)}>
        <span className="flex h-8 w-full items-center justify-center rounded-full bg-brand-green px-3.5 text-sm font-semibold whitespace-nowrap text-[#03031c]">Feedback</span>
      </button>
      {open && <FeedbackForm onClose={close} />}
    </>
  );
}

function FeedbackForm({ onClose }: { onClose: () => void }) {
  const page = pageName(usePathname());
  const file = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<FeedbackKind>("broken");
  const [body, setBody] = useState("");
  const [shot, setShot] = useState<Shot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (sent)
    return (
      <Panel title="Feedback" onClose={onClose}>
        <div role="status" className="flex flex-1 flex-col items-center justify-center gap-7 py-10 text-center">
          <span className="flex size-28 items-center justify-center rounded-full bg-brand-green text-[#03031c]">
            <Check className="size-14" strokeWidth={2.4} />
          </span>
          <p className="text-4xl leading-[1.06] font-semibold tracking-[-0.035em]">
            Got it.
            <br />
            Thank you!
          </p>
        </div>
        <button type="button" onClick={onClose} className={big}>
          Done
        </button>
        <button
          type="button"
          onClick={() => {
            setBody("");
            setShot(null);
            setSent(false);
          }}
          className="mt-1 min-h-12 w-full font-medium text-muted hover:text-foreground"
        >
          Send another
        </button>
      </Panel>
    );

  return (
    <Panel title="Send feedback" onClose={onClose}>
      <form
        className="flex flex-1 flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const failed = await sendFeedback(kind, body, page, shot);
          setBusy(false);
          if (failed) setError(failed);
          else setSent(true);
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          {kinds.map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "min-h-12 rounded-full border text-[15px] font-semibold whitespace-nowrap",
                kind === k ? "border-accent bg-accent text-accent-foreground" : "border-border-strong hover:bg-surface-raised",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <textarea
          aria-label="Your feedback"
          placeholder={kinds.find(([k]) => k === kind)![2]}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={4000}
          rows={6}
          className="w-full shrink-0 resize-none rounded-[22px] border border-border-strong bg-background px-4 py-3.5 text-lg leading-snug placeholder:text-muted"
        />
        <input
          ref={file}
          type="file"
          accept="image/*"
          aria-label="Screenshot"
          className="hidden"
          onChange={async (e) => {
            const picked = e.target.files?.[0];
            // So picking the same picture again still counts.
            e.target.value = "";
            if (!picked) return;
            setError("");
            const next = await readShot(picked);
            if (next) setShot(next);
            else setError("That picture didn’t open. Try another one.");
          }}
        />
        {shot ? (
          <div className="relative self-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shot.thumb} alt="Your screenshot" className="max-h-36 max-w-48 rounded-xl ring-1 ring-border-strong" />
            <button type="button" aria-label="Remove screenshot" onClick={() => setShot(null)} className="absolute -top-4 -right-4 flex size-11 items-center justify-center">
              <span className="flex size-7 items-center justify-center rounded-full bg-accent text-accent-foreground ring-3 ring-background">
                <X className="size-4" strokeWidth={2.5} />
              </span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => file.current?.click()}
            className="flex min-h-12 items-center gap-2 self-start rounded-full border border-border-strong px-5 text-base font-semibold hover:bg-surface-raised"
          >
            <ImagePlus className="size-5" />
            Add a screenshot
          </button>
        )}
        <div className="mt-auto flex flex-col gap-3 pt-2">
          {error && (
            <p role="alert" className="text-center text-sm font-medium text-loss">
              {error}
            </p>
          )}
          <p className="text-center text-[13px] text-muted">We also get the page you’re on and your phone type.</p>
          <button type="submit" disabled={busy || !body.trim()} className={big}>
            {busy ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </Panel>
  );
}
