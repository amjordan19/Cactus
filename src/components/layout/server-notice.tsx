"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

/**
 * A short note at the bottom of the screen when the server turns something
 * down (a trade without enough cash, a vote that closed, no connection).
 */
export function ServerNotice() {
  const [text, setText] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (e: Event) => {
      setText(String((e as CustomEvent).detail ?? "Something went wrong."));
      clearTimeout(timer);
      timer = setTimeout(() => setText(""), 6000);
    };
    window.addEventListener("cactus-error", show);
    return () => {
      window.removeEventListener("cactus-error", show);
      clearTimeout(timer);
    };
  }, []);
  if (!text) return null;
  return (
    <div role="alert" className="fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8 lg:left-64">
      <div className="flex max-w-md items-start gap-3 rounded-2xl bg-navy px-4 py-3 text-sm text-white shadow-lg dark:bg-surface-raised dark:text-foreground">
        <p className="min-w-0 flex-1">{text}</p>
        <button type="button" aria-label="Dismiss" onClick={() => setText("")} className="shrink-0 opacity-70 hover:opacity-100">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
