"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { useSession } from "@/lib/session";
import { codeFrom, homePath, joinFromInvite, loadInvite, type Invite } from "@/lib/waiting";
import { MakeAccount } from "./account";
import { bottomPad, Brand, ClubPicture, Face, green, h1, Screen, SOFT, topPad, useHydrated } from "./ui";
import { chooseClub } from "./room";

/** A friend's invite: make an account (if you need one), then see their club and join. */
export function InvitePage() {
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
  useEffect(() => {
    if (code) void loadInvite(code, by).then(setInvite);
  }, [code, by, uid]);

  const state = code ? invite : "gone";
  const enter = (club: Invite) => {
    chooseClub(club.slug);
    const home = homePath();
    router.replace(home === "/waiting" ? home : `/clubs/${club.slug}`);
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
  if (!uid) return <MakeAccount invite={state} path={path} />;
  const more = state.count - 3;
  return (
    <Screen navy className={cn(topPad, bottomPad, "px-6")}>
      <Brand />
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-8 text-center">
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
      {error && (
        <p role="alert" className="mb-3 text-center text-base font-medium text-[#ff9aa0]">
          {error}
        </p>
      )}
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
      {!state.member && (
        <Link href={homePath()} className={cn("mt-2 flex h-12 items-center justify-center font-medium", SOFT)}>
          Not now
        </Link>
      )}
    </Screen>
  );
}
