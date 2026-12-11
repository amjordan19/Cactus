"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut, useSession } from "@/lib/session";
import { RedeemStatus } from "@/components/portfolio/redeem";

/** Who's signed in, with a Sign out button. Shown under the settings list. */
export function SignOut() {
  const router = useRouter();
  const s = useSession();
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface lg:rounded-none lg:border-0 lg:border-t lg:bg-transparent lg:pt-4">
      <RedeemStatus />
      {s && (
        <p className="truncate px-4 pt-3 text-xs text-subtle lg:px-3 lg:pt-0">
          Signed in as {s.email}
        </p>
      )}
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
    </div>
  );
}
