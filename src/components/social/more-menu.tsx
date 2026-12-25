"use client";

import { useState } from "react";
import { Ban, Flag, MoreHorizontal, Trash2, UserX, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { Sheet } from "@/components/club/club-view";
import { mod, report, setBlock, useSafety, type ReportKind } from "@/lib/safety";
import { fetchProfile, profileByHandle, useSocial } from "@/lib/social-server";

const reasons = ["Spam or scam", "Harassment or hate", "Stock manipulation", "Pretending to be someone", "Sexual or violent", "Something else"];
const row = "flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-medium hover:bg-surface-raised/60 disabled:opacity-50";

/**
 * The ••• on something someone else made: report it or block them. Moderators
 * can also remove it or ban them.
 */
export function MoreMenu({
  kind,
  target,
  person,
  small,
  className,
}: {
  kind: ReportKind;
  /** The thing's id (a club's code). For a person, left out: their handle is enough. */
  target?: string;
  person?: { handle: string; name: string };
  small?: boolean;
  className?: string;
}) {
  const social = useSocial();
  const { blocked, moderator } = useSafety();
  const [step, setStep] = useState<"closed" | "menu" | "reasons" | "block" | "ban" | "done">("closed");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const known = person && profileByHandle(social, person.handle);
  const isBlocked = !!person && blocked.some((b) => b.handle === person.handle);
  const first = person?.name.split(" ")[0] ?? "";
  const personId = async () => known?.id ?? (person ? (await fetchProfile(person.handle))?.id : undefined);

  const open = () => {
    setError("");
    setStep("menu");
  };
  /** Runs one action, then says it's done (or just closes) or why it wasn't. */
  const act = async (text: string | null, run: () => Promise<string | null>) => {
    setBusy(true);
    setError("");
    const failed = await run();
    setBusy(false);
    if (failed) return setError(failed);
    setDone(text ?? "");
    setStep(text ? "done" : "closed");
  };
  const onPerson = (run: (id: string) => Promise<string | null>) => async () => {
    const id = await personId();
    return id ? run(id) : "That person isn't on Cactus any more.";
  };
  const sendReport = (reason: string) =>
    act("Thanks. We'll take a look.", kind === "person" ? onPerson((id) => report("person", id, reason)) : () => report(kind, target!, reason));

  return (
    // Taps inside the sheet stay here, not on the post or reply underneath.
    <span data-keep className={cn("inline-flex", className)} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={open}
        aria-label={`More options for this ${kind}`}
        className={cn("rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground", small ? "px-1.5 py-1" : "px-2.5 py-1.5")}
      >
        <MoreHorizontal className={small ? "size-3.5" : "size-4"} />
      </button>
      {step !== "closed" && (
        <Sheet
          title={step === "reasons" ? "What's wrong with it?" : step === "block" ? `Block ${first}?` : step === "ban" ? `Ban ${first}?` : step === "done" ? "Done" : "Options"}
          onClose={() => setStep("closed")}
        >
          {step === "done" ? (
            <>
              <p role="status" className="text-[15px] text-muted">{done}</p>
              <button type="button" onClick={() => setStep("closed")} className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground">
                OK
              </button>
            </>
          ) : step === "block" || step === "ban" ? (
            <>
              <p className="text-[15px] text-muted">
                {step === "block"
                  ? "You won't see each other's posts or be able to message. Clubs you share still work."
                  : "They're signed out and can't get back in. Their posts are hidden. You can undo this in Reports."}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => act(null, onPerson((id) => (step === "block" ? setBlock(id, true) : mod.ban(id, true))))}
                className="mt-5 w-full rounded-full bg-loss py-3 text-sm font-semibold text-white disabled:opacity-60 dark:text-black"
              >
                {step === "block" ? "Block" : "Ban"} {first}
              </button>
            </>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-card border border-border">
              {step === "reasons" ? (
                reasons.map((r) => (
                  <button key={r} type="button" disabled={busy} onClick={() => sendReport(r)} className={row}>
                    {r}
                  </button>
                ))
              ) : (
                <>
                  <Choice busy={busy} icon={Flag} label={kind === "person" ? `Report ${first}` : `Report ${kind}`} onClick={() => setStep("reasons")} />
                  {person && (
                    <Choice
                      busy={busy}
                      icon={UserX}
                      label={isBlocked ? `Unblock ${first}` : `Block ${first}`}
                      onClick={() => (isBlocked ? void act(null, onPerson((id) => setBlock(id, false))) : setStep("block"))}
                    />
                  )}
                  {moderator && kind !== "person" && kind !== "club" && (
                    <Choice busy={busy} icon={Trash2} label={`Remove ${kind}`} danger onClick={() => act(null, () => mod.remove(kind, target!))} />
                  )}
                  {moderator && person && <Choice busy={busy} icon={Ban} label={`Ban ${first}`} danger onClick={() => setStep("ban")} />}
                </>
              )}
            </div>
          )}
          {error && <p className="mt-3 text-sm text-loss">{error}</p>}
        </Sheet>
      )}
    </span>
  );
}

function Choice({ icon: Icon, label, onClick, danger, busy }: { icon: LucideIcon; label: string; onClick: () => void; danger?: boolean; busy: boolean }) {
  return (
    <button type="button" disabled={busy} onClick={onClick} className={cn(row, danger && "text-loss")}>
      <Icon className="size-[18px] shrink-0" /> <span className="truncate">{label}</span>
    </button>
  );
}
