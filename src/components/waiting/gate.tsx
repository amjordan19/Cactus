"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/session";

/** In the full app: sends anyone still in the waiting room back to their club, and covers the page meanwhile. */
export function WaitingGate() {
  const router = useRouter();
  const waiting = useSession()?.waiting === true;
  useEffect(() => {
    if (waiting) router.replace("/waiting");
  }, [waiting, router]);
  return waiting ? <div className="fixed inset-0 z-[64] bg-background" /> : null;
}
