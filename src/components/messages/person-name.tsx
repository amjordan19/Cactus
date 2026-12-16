"use client";

import { useEffect } from "react";
import { useRealPerson } from "@/lib/chat-server";
import { fetchProfile } from "@/lib/social-server";
import { backendOn } from "@/lib/backend";

/** A real person's name, looked up by @handle (shows the handle until it loads). */
export function PersonName({ handle, fallback }: { handle: string; fallback: string }) {
  const p = useRealPerson(handle);
  useEffect(() => {
    if (backendOn && !p) void fetchProfile(handle);
  }, [handle, p]);
  return <>{p?.name ?? fallback}</>;
}
