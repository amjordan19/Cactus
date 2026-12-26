"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSession } from "@/lib/session";
import { codeFrom, go, homePath, joinFromInvite, loadInvite, type Invite } from "@/lib/waiting";
import { MakeAccount } from "./account";
import { bottomPad, Brand, ClubPicture, Face, green, h1, NAVY, Screen, SOFT, topPad, useHydrated } from "./ui";
import { chooseClub } from "./room";

/** "#account" is the sign-up step, so the phone's back button returns to the club. */
const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/**
 * A friend's invite: their club, then what Cactus is (`about`, from the
 * website) for anyone who hasn't joined. Joining asks for an account first.
 */
export function InvitePage({ about, footer }: { about: ReactNode; footer: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const hydrated = useHydrated();
  const me = useSession();
  const found = codeFrom(path);
  const code = found?.code;
  const by = found?.by;
  const [invite, setInvite] = useState<Invite | "gone" | "offline" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const uid = me?.id;
  const signingUp = useSyncExternalStore(
    onHash,
    () => location.hash === "#account",
    () => false,
  );
  useEffect(() => {
    if (signingUp) window.scrollTo(0, 0);
  }, [signingUp]);
  useEffect(() => {
    if (code) void loadInvite(code, by).then(setInvite);
  }, [code, by, uid]);

  const state = code ? invite : "gone";
  const enter = (club: Invite) => {
    chooseClub(club.slug);
    const home = homePath();
    go(router, home === "/waiting" ? home : `/clubs/${club.slug}`);
  };
  if (!hydrated || !state) return <Screen navy>{null}</Screen>;
  if (typeof state === "string")
    return (
      <Screen navy className={cn(topPad, bottomPad, "px-6")}>
        <Brand />
        <h1 className={cn(h1, "flex flex-1 items-center text-[36px]")}>{state === "gone" ? "That invite link didn’t work. Ask your friend for a new one." : "Can’t reach Cactus. Check your connection."}</h1>
        {state === "gone" ? (
          <Link href={me ? homePath() : "/start"} className={green}>
            {me ? "Go to Cactus" : "Start your own club"}
          </Link>
        ) : (
          <button type="button" onClick={() => location.reload()} className={green}>
            Try again
          </button>
        )}
      </Screen>
    );
  if (!uid && signingUp) return <MakeAccount invite={state} path={path} />;
  const more = state.count - 3;
  const join = uid ? (
    <button
      type="button"
      disabled={busy}
      className={green}
      onClick={async () => {
        if (state.member) return enter(state);
        setBusy(true);
        setError("");
        const failed = await joinFromInvite(code!);
        if (failed) {
          setBusy(false);
          return setError(failed);
        }
        enter(state);
      }}
    >
      {busy ? "Joining…" : state.member ? "You’re in. Open the club" : "Join the club"}
    </button>
  ) : (
    <a href="#account" className={green}>
      Join the club
    </a>
  );
  const problem = error && (
    <p role="alert" className="mb-3 text-center text-base font-medium text-[#ff9aa0]">
      {error}
    </p>
  );
  const club = (
    <Screen navy className={cn(topPad, bottomPad, "px-6")}>
      <Brand />
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-8 text-center">
        {!uid && state.by && <p className="text-[21px] leading-tight font-semibold tracking-[-0.02em]">{state.by.name} invited you to</p>}
        <ClubPicture name={state.name} photo={state.photo} className="size-[116px] text-[44px]" />
        <div>
          <h1 className={cn(h1, "text-4xl break-words")}>{state.name}</h1>
          {state.about && <p className={cn("mt-2.5 text-lg text-pretty", SOFT)}>{state.about}</p>}
        </div>
        <ul className="mt-4 flex justify-center gap-5">
          {state.members.slice(0, 3).map((m, i) => (
            <li key={i} className="flex w-[92px] flex-col items-center gap-2 text-[17px] font-medium">
              <Face name={m.name} photo={m.photo} className="size-[92px] text-[30px]" />
              <span className="max-w-full truncate">{m.name}</span>
            </li>
          ))}
        </ul>
        {more > 0 && <p className={SOFT}>and {more} more</p>}
      </div>
      {problem}
      {join}
      {!state.member && (
        <div className={cn("mt-2 flex h-12 items-center justify-center gap-8 font-medium", SOFT)}>
          <a href="#video" className="flex h-full items-center gap-1.5">
            What’s Cactus?
            <ChevronDown aria-hidden="true" className="size-5" />
          </a>
          {uid && (
            <Link href={homePath()} className="flex h-full items-center">
              Not now
            </Link>
          )}
        </div>
      )}
    </Screen>
  );
  if (state.member) return club;
  return (
    <div className="overflow-x-clip bg-white text-[17px] leading-normal text-[#03031c] scheme-light">
      {club}
      {about}
      <section className={NAVY}>
        <div className="mx-auto flex max-w-[480px] flex-col items-center gap-6 px-6 py-16 text-center">
          <h2 className={cn(h1, "text-[44px]")}>You in?</h2>
          {join}
          {problem}
        </div>
      </section>
      {footer}
    </div>
  );
}
