"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
<<<<<<< HEAD
import { LogOut, RotateCcw } from "lucide-react";
import { useSafety } from "@/lib/safety";
import { reportsSection, signUpsSection } from "@/lib/settings-sections";
=======
import { Flag, LogOut, RotateCcw } from "lucide-react";
import { useSafety } from "@/lib/safety";
>>>>>>> origin/main
import { CONTACT_EMAIL } from "@/lib/legal";
import { resetApp } from "@/lib/reset";
import { signOut, useSession } from "@/lib/session";
import { RedeemStatus } from "@/components/portfolio/redeem";

/** Who's signed in, with a Sign out button. Shown under the settings list. */
export function SignOut() {
  const router = useRouter();
  const s = useSession();
  const { moderator } = useSafety();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface lg:rounded-none lg:border-0 lg:border-t lg:bg-transparent lg:pt-4">
      <RedeemStatus />
      {s && (
        <p className="truncate px-4 pt-3 text-xs text-subtle lg:px-3 lg:pt-0">
          Signed in as {s.email}
        </p>
      )}
<<<<<<< HEAD
      {moderator &&
        [reportsSection, signUpsSection].map(({ slug, title, icon: Icon }) => (
          <Link
            key={slug}
            href={`/settings/${slug}`}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface-hover/60 hover:text-foreground lg:rounded-lg lg:px-3 lg:py-2"
          >
            <Icon className="size-4 shrink-0" />
            {title}
          </Link>
        ))}
=======
      {moderator && (
        <Link
          href="/settings/reports"
          className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface-hover/60 hover:text-foreground lg:rounded-lg lg:px-3 lg:py-2"
        >
          <Flag className="size-4 shrink-0" />
          Reports
        </Link>
      )}
>>>>>>> origin/main
      <button
        type="button"
        onClick={() => {
          signOut();
          router.replace("/login");
        }}
        className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-loss transition-colors hover:bg-surface-hover/60 lg:rounded-lg lg:px-3 lg:py-2"
      >
        <LogOut className="size-4 shrink-0" />
        Sign out
      </button>
      {confirm ? (
        <div className="mx-4 mb-3 rounded-xl border border-loss/40 bg-loss/5 p-3 lg:mx-3">
          <p className="text-sm font-medium">Reset the app?</p>
          <p className="mt-0.5 text-xs text-muted">Erases everything on this device and starts you over.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setConfirm(false)} className="flex-1 rounded-full border border-border py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="button" onClick={resetApp} className="flex-1 rounded-full bg-loss py-2 text-sm font-semibold text-white">
              Erase everything
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirm(true)}
          className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface-hover/60 lg:rounded-lg lg:px-3 lg:py-2"
        >
          <RotateCcw className="size-4 shrink-0" />
          Reset app
        </button>
      )}
      <p className="flex gap-4 px-4 pt-1 pb-3 text-xs text-subtle lg:px-3">
        <Link href="/terms" className="hover:text-foreground hover:underline">Terms</Link>
        <Link href="/privacy" className="hover:text-foreground hover:underline">Privacy</Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground hover:underline">Contact</a>
      </p>
    </div>
  );
}
