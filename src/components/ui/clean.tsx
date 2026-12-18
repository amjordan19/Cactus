"use client";

import { useClean } from "@/lib/profanity";

/** Someone's words, with swear words hidden if the reader's setting says so. */
export function Clean({ text }: { text: string }) {
  return <>{useClean(text)}</>;
}
