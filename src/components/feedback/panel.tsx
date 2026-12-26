"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** Fills the phone's screen; a centered box on a computer. */
export function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  // On <body>, because the top bar's blur would otherwise trap it.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex justify-center bg-background sm:items-center sm:bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full flex-col overflow-y-auto overscroll-contain bg-background px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-h-[90dvh] sm:min-h-[560px] sm:max-w-md sm:rounded-3xl sm:pt-5 sm:shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.035em]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-raised hover:bg-surface-hover">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
