"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Camera, ChevronLeft } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { toSquare } from "@/lib/photo";
import { refreshProfile, updateSession, useSession } from "@/lib/session";
import { initialsOf, toneOf } from "@/lib/tones";
import { go, takePhoto } from "@/lib/waiting";

/* The waiting room's look: the website's navy, white and green, the same in every theme. */
export const NAVY = "bg-[#03031c] text-white";
export const SOFT = "text-[#c9cbe6]";
export const MUTE = "text-[#4c4c6d]";
const button = "flex h-14 w-full items-center justify-center rounded-full px-6 text-lg font-semibold whitespace-nowrap transition-colors disabled:opacity-60";
export const green = cn(button, "bg-[#0af97a] text-[#03031c] hover:bg-[#5cffab]");
export const round = "flex size-11 shrink-0 items-center justify-center rounded-full";
export const topPad = "pt-[calc(env(safe-area-inset-top)+16px)]";
export const bottomPad = "pb-[calc(env(safe-area-inset-bottom)+24px)]";
export const h1 = "font-semibold tracking-[-0.035em] leading-[1.06]";

export const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/** One phone-wide column, centered on bigger screens. */
export function Screen({ navy, className, children }: { navy?: boolean; className?: string; children: ReactNode }) {
  return (
    <main className={cn("min-h-dvh text-[17px] leading-[1.4] scheme-light", navy ? NAVY : "bg-white text-[#03031c]")}>
      <div className={cn("mx-auto flex min-h-dvh w-full max-w-[480px] flex-col", className)}>{children}</div>
    </main>
  );
}

export function Brand() {
  return (
    <span className="flex min-h-11 items-center gap-2.5 text-[23px] font-semibold tracking-[-0.03em]">
      <LogoMark className="h-[30px]" />
      Cactus
    </span>
  );
}

/** Someone's photo, or their initials. */
export function Face({ name, photo, className }: { name: string; photo?: string | null; className?: string }) {
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo} alt={name} className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span role="img" aria-label={name} className={cn("flex shrink-0 items-center justify-center rounded-full font-semibold", toneOf(name), className)}>
      {initialsOf(name)}
    </span>
  );
}

const tones = [0, 2, 3, 4, 5];
/** A club's photo, or its initials on a soft color picked from its name. */
export function ClubPicture({ name, photo, className }: { name: string; photo?: string | null; className?: string }) {
  if (photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" className={cn("shrink-0 rounded-[28%] object-cover", className)} />;
  const n = tones[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % tones.length];
  return (
    <span aria-hidden="true" className={cn("tone flex shrink-0 items-center justify-center rounded-[28%] font-semibold tracking-[-0.03em]", `tone-${n}`, className)}>
      {name.trim() ? initialsOf(name) : <Camera className="size-[36%]" strokeWidth={1.8} />}
    </span>
  );
}

export function Field({ label, className, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block text-[15px] font-medium">
      {label}
      <input
        {...input}
        className={cn(
          "mt-1.5 block h-[50px] w-full rounded-[14px] border border-[#b9b9d0] bg-white px-4 text-[17px] font-normal text-[#03031c] outline-none placeholder:text-[#6c6c8c] focus:border-[#03031c] focus:ring-1 focus:ring-[#03031c]",
          className,
        )}
      />
    </label>
  );
}

export function Problem({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="text-base font-medium text-[#c90d25]">
      {text}
    </p>
  ) : null;
}

/** A button that opens the phone's photo picker. */
export function PhotoButton({ size, onPhoto, onError, className, label, children }: { size?: number; onPhoto: (photo: string) => void; onError: (text: string) => void; className?: string; label?: string; children: ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" aria-label={label} onClick={() => ref.current?.click()} className={className}>
        {children}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        aria-label={label ?? "Choose a photo"}
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            onPhoto(await toSquare(file, size));
          } catch {
            onError("That photo couldn’t be opened. Try another one.");
          }
        }}
      />
    </>
  );
}

export function BackBar({ title, onBack }: { title?: string; onBack: () => void }) {
  return (
    <div className="-ml-2.5 flex items-center gap-1">
      <button type="button" onClick={onBack} aria-label="Back" className={round}>
        <ChevronLeft className="size-[26px]" />
      </button>
      {title && <h1 className={cn(h1, "text-[30px]")}>{title}</h1>}
    </div>
  );
}

/**
 * Only for someone who's signed in and waiting. Signed out goes to /start; once
 * trading opens (or for an account that skips the waiting room), to the app.
 */
export function Waiting({ children }: { children: ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const me = useSession();
  const [checked, setChecked] = useState(false);
  const to = !hydrated ? null : !me ? "/start" : checked && !me.waiting ? "/individual" : null;
  useEffect(() => {
    if (to) go(router, to);
  }, [to, router]);
  // Ask the server again on every visit, and again the moment trading opens.
  useEffect(() => {
    void refreshProfile().finally(() => setChecked(true));
  }, []);
  const opensAt = me?.opensAt;
  useEffect(() => {
    if (!opensAt) return;
    const wait = Date.parse(opensAt) - Date.now() + 1000;
    // Longer than a day: the next visit will check.
    if (wait < 0 || wait > 86_400_000) return;
    const t = setTimeout(() => void refreshProfile(), wait);
    return () => clearTimeout(t);
  }, [opensAt]);
  // The photo picked at sign-up, now that there's an account to put it on.
  const email = me?.id ? me.email : undefined;
  useEffect(() => {
    const photo = email && takePhoto(email);
    if (photo) void updateSession({ photo });
  }, [email]);
  if (!hydrated || !me?.waiting) return <main className="min-h-dvh bg-white" />;
  return children;
}
