"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronRight, Link2, SlidersHorizontal } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Sheet } from "@/components/club/club-view";
import { DESCRIPTION_ID, DESCRIPTION_MAX } from "@/components/club/club-preview";
import { Avatar } from "@/components/site/friends";
import { Clean } from "@/components/ui/clean";
import { clubChatOf, useChats } from "@/lib/chat-server";
import { money, moneyState, useMoney, type MoneyState } from "@/lib/club-server";
import { cn } from "@/lib/cn";
import { useSession } from "@/lib/session";
import { codeFrom, invitePath, setClubInfo } from "@/lib/waiting";
import { BackBar, bottomPad, Brand, ClubPicture, Face, Field, green, h1, MUTE, NAVY, PhotoButton, Problem, round, Screen, SOFT, topPad, Waiting } from "./ui";

/* ------------------------------------------------------------------------ */
/* Which club is showing                                                    */
/* ------------------------------------------------------------------------ */

const CLUB = "cactus.waiting.club";
const listeners = new Set<() => void>();
/** Shows this club from now on (for someone in more than one). */
export function chooseClub(slug: string) {
  try {
    localStorage.setItem(CLUB, slug);
  } catch {}
  listeners.forEach((l) => l());
}
const chosen = () => {
  try {
    return localStorage.getItem(CLUB);
  } catch {
    return null;
  }
};

export function clubsOf(s: MoneyState) {
  const mine = new Map(s.members.filter((m) => m.user_id === s.me && !m.left_at).map((m) => [m.club_id, m.joined_at]));
  return s.clubs.filter((c) => mine.has(c.id)).sort((a, b) => Date.parse(mine.get(b.id)!) - Date.parse(mine.get(a.id)!));
}

/** The club on screen: its people, its description and whether you look after it. */
export function useClub() {
  const s = useMoney();
  const slug = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => void listeners.delete(cb)),
    chosen,
    () => null,
  );
  return useMemo(() => {
    const clubs = clubsOf(s);
    const club = clubs.find((c) => c.slug === slug) ?? clubs[0];
    const rows = s.members.filter((m) => m.club_id === club?.id && !m.left_at).sort((a, b) => Date.parse(a.joined_at) - Date.parse(b.joined_at) || a.user_id.localeCompare(b.user_id));
    // Same rule as the database's club_starter().
    const starter = rows.find((m) => m.user_id === club?.created_by) ?? rows[0];
    return {
      ready: s.ready,
      clubs,
      club,
      about: (club?.settings?.[DESCRIPTION_ID] ?? "").trim(),
      mine: !!s.me && starter?.user_id === s.me,
      people: rows.map((m) => ({ id: m.user_id, me: m.user_id === s.me, name: (s.people[m.user_id]?.name ?? "Someone").split(" ")[0], full: s.people[m.user_id]?.name, photo: s.people[m.user_id]?.avatar })),
    };
  }, [s, slug]);
}

/* ------------------------------------------------------------------------ */
/* New messages                                                             */
/* ------------------------------------------------------------------------ */

const seenKey = (slug: string) => `cactus.waiting.seen.${slug}`;
export function markSeen(slug: string) {
  try {
    localStorage.setItem(seenKey(slug), new Date().toISOString());
  } catch {}
}
const seenAt = (slug: string) => {
  try {
    return Date.parse(localStorage.getItem(seenKey(slug)) ?? "") || 0;
  } catch {
    return 0;
  }
};

/* ------------------------------------------------------------------------ */
/* Screens                                                                  */
/* ------------------------------------------------------------------------ */

const settingsButton = (
  <Link href="/waiting/settings" aria-label="Settings" className={cn(round, "bg-[#23234d] text-white")}>
    <SlidersHorizontal className="size-[22px]" />
  </Link>
);

/** /waiting: your club, or start or join one. */
export function Room() {
  return (
    <Waiting>
      <RoomInside />
    </Waiting>
  );
}
function RoomInside() {
  const { ready, club } = useClub();
  if (!ready) return <Screen>{<div className={cn(NAVY, "h-[340px] rounded-b-[36px]")} />}</Screen>;
  return club ? <ClubPage /> : <StartOrJoin />;
}

/** /waiting/another: the same choice, for someone who already has a club. */
export function AnotherClub() {
  return (
    <Waiting>
      <StartOrJoin back />
    </Waiting>
  );
}

function StartOrJoin({ back }: { back?: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const friend = "size-[clamp(80px,27vw,108px)]";
  const overlap = cn(friend, "-ml-[18px] shadow-[0_0_0_5px_#0af97a]");
  return (
    <Screen navy className={cn(topPad, bottomPad, "gap-6 px-5")}>
      <div className="flex items-center justify-between px-1">{back ? <BackBar onBack={() => router.push("/waiting/settings")} /> : <Brand />}{!back && settingsButton}</div>
      <h1 className={cn(h1, "px-1 text-[40px]")}>
        Start a club,
        <br />
        or join one.
      </h1>
      <Link href="/waiting/new" className="flex min-h-[250px] flex-1 flex-col justify-between gap-6 rounded-[32px] bg-[#0af97a] px-6 py-[26px] text-[#03031c] hover:bg-[#5cffab]">
        <span className="flex">
          <Avatar who="Maya" className={friend} />
          <Avatar who="Sam" className={overlap} />
          <Avatar who="Jordan" className={overlap} />
        </span>
        <span className="flex items-end justify-between gap-3">
          <span>
            <span className={cn(h1, "block text-[30px]")}>Start a club</span>
            <span className="mt-1.5 block font-medium">Name it, then invite friends.</span>
          </span>
          <span className={cn(round, NAVY)}>
            <ChevronRight className="size-[22px]" />
          </span>
        </span>
      </Link>
      <form
        noValidate
        className="flex flex-col gap-4 rounded-[32px] bg-white px-6 py-[26px] text-[#03031c]"
        onSubmit={(e) => {
          e.preventDefault();
          const found = codeFrom(text);
          if (!found) return setError(text.trim() ? "That doesn’t look like an invite. Check it and try again." : "Paste the invite your friend sent.");
          router.push(invitePath(found.code, found.by));
        }}
      >
        <label htmlFor="invite" className={cn(h1, "text-[30px]")}>
          Join a friend’s club
        </label>
        <div className="flex gap-2.5">
          <input
            id="invite"
            value={text}
            onChange={(e) => (setText(e.target.value), setError(""))}
            placeholder="Invite link or code"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            className="h-[52px] min-w-0 flex-1 rounded-full border border-[#b9b9d0] bg-white px-[18px] outline-none placeholder:text-[#6c6c8c] focus:border-[#03031c]"
          />
          <button type="submit" className={cn(NAVY, "h-[52px] shrink-0 rounded-full px-6 font-semibold")}>
            Join
          </button>
        </div>
        <Problem text={error} />
      </form>
    </Screen>
  );
}

/** The name, photo and description form, for a new club or an existing one. */
export function ClubForm({ start, submitLabel, onSubmit }: { start?: { name: string; about: string; photo: string | null }; submitLabel: string; onSubmit: (v: { name: string; about: string; photo: string | null }) => Promise<string | null> }) {
  const [name, setName] = useState(start?.name ?? "");
  const [about, setAbout] = useState(start?.about ?? "");
  const [photo, setPhoto] = useState(start?.photo ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const small = "flex h-11 items-center rounded-full border border-[#b9b9d0] bg-white px-5 text-base font-semibold whitespace-nowrap";
  return (
    <form
      noValidate
      className="flex flex-1 flex-col gap-[22px]"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        if (name.trim().length < 2) return setError("Give the club a name.");
        setBusy(true);
        setError("");
        const failed = await onSubmit({ name: name.trim(), about: about.trim(), photo });
        if (failed) {
          setBusy(false);
          setError(failed);
        }
      }}
    >
      <div className="flex items-center gap-[18px]">
        <ClubPicture name={name} photo={photo} className="size-[104px] text-[40px]" />
        <div className="flex flex-wrap gap-2">
          <PhotoButton size={256} onPhoto={setPhoto} onError={setError} className={small}>
            {photo ? "Change photo" : "Add a photo"}
          </PhotoButton>
          {photo && (
            <button type="button" onClick={() => setPhoto(null)} className={cn(small, "border-transparent px-3")}>
              Remove
            </button>
          )}
        </div>
      </div>
      <Field label="Club name" placeholder="Friday Night Fund" maxLength={40} value={name} onChange={(e) => (setName(e.target.value), setError(""))} />
      <Field label="What’s it about?" placeholder="Optional" maxLength={Math.min(80, DESCRIPTION_MAX)} value={about} onChange={(e) => setAbout(e.target.value)} />
      <Problem text={error} />
      <div className="flex-1" />
      <button type="submit" disabled={busy} className={green}>
        {busy ? "One moment…" : submitLabel}
      </button>
    </form>
  );
}

export function NewClub() {
  const router = useRouter();
  // Made already, but the photo didn't save: a second tap only tries that again.
  const [made, setMade] = useState<string | null>(null);
  return (
    <Waiting>
      <Screen className={cn(topPad, bottomPad, "gap-5 px-6")}>
        <BackBar onBack={() => router.back()} />
        <h1 className={cn(h1, "text-[34px]")}>Start your club</h1>
        <ClubForm
          submitLabel="Start the club"
          onSubmit={async (v) => {
            let slug = made;
            if (!slug) {
              const r = await money.createClub(v.name, 0, v.about ? { [DESCRIPTION_ID]: v.about } : {});
              if (r.error || !r.data) return r.error ?? "That didn’t work. Try again.";
              slug = r.data.slug;
              setMade(slug);
            }
            const id = moneyState().clubs.find((c) => c.slug === slug)?.id;
            if (id && (v.photo || made)) {
              const failed = await setClubInfo(id, v);
              if (failed) return failed;
            }
            chooseClub(slug);
            router.replace("/waiting");
            return null;
          }}
        />
      </Screen>
    </Waiting>
  );
}

function ClubPage() {
  const { club, clubs, people, about, mine } = useClub();
  const me = useSession();
  const [picking, setPicking] = useState(false);
  if (!club) return null;
  const alone = people.length === 1;
  const seats = Math.max(0, 4 - people.length);
  const size = alone ? "size-[68px] text-[22px]" : "size-[62px] text-xl";
  const title = <h1 className={cn(h1, "min-w-0 text-[27px] break-words")}>{club.name}</h1>;
  return (
    <Screen>
      <div className={cn(NAVY, topPad, "flex flex-col gap-[22px] rounded-b-[36px] px-5 pb-[26px]")}>
        <div className="flex items-center justify-between">
          <LogoMark className="h-[30px]" />
          {settingsButton}
        </div>
        <div className="flex items-center gap-4">
          <ClubPicture name={club.name} photo={club.photo} className="size-[76px] text-[29px]" />
          <div className="min-w-0 flex-1">
            {clubs.length > 1 ? (
              <button type="button" onClick={() => setPicking(true)} aria-label={`${club.name}. Switch clubs`} className="flex min-h-11 max-w-full items-center gap-1.5 text-left">
                {title}
                <ChevronDown className="size-5 shrink-0" />
              </button>
            ) : (
              title
            )}
            {about && <p className={cn("mt-1 line-clamp-2 text-base", SOFT)}>{about}</p>}
          </div>
        </div>
        <ul aria-label="Members" className="-mx-5 flex gap-[clamp(10px,5vw,26px)] overflow-x-auto px-[26px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {people.map((p) => (
            <li key={p.id} className={cn("flex w-[62px] shrink-0 flex-col items-center gap-[7px] text-[15px]", alone && "w-[68px]", SOFT)}>
              <Face name={p.full ?? p.name} photo={p.me ? (me?.photo ?? p.photo) : p.photo} className={size} />
              {!alone && <span className="max-w-full truncate">{p.me ? "You" : p.name}</span>}
            </li>
          ))}
          {Array.from({ length: seats }, (_, i) => (
            <li key={i} aria-hidden="true" className={cn("shrink-0 rounded-full border-2 border-dashed border-[#5a5a8c]", size)} />
          ))}
        </ul>
        {alone && (
          <p className={cn(h1, "text-[30px]")}>
            It’s just you so far.
            <br />
            Who’s in?
          </p>
        )}
        <InviteFriends code={club.code} name={club.name} by={me?.handle} mine={mine} />
      </div>
      <div className={cn("flex flex-col gap-3.5 px-5 pt-[18px]", bottomPad)}>
        <Opens at={me?.opensAt} />
        <ChatCard clubId={club.id} slug={club.slug} alone={alone} />
      </div>
      {picking && (
        <Sheet title="Your clubs" onClose={() => setPicking(false)}>
          <ul className="flex flex-col">
            {clubs.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => (chooseClub(c.slug), setPicking(false))} className="flex min-h-16 w-full items-center gap-3 text-left text-[17px] font-semibold">
                  <ClubPicture name={c.name} photo={c.photo} className="size-11 text-base" />
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  {c.id === club.id && <Check aria-label="Showing now" className="size-5" />}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </Screen>
  );
}

function InviteFriends({ code, name, by, mine }: { code: string; name: string; by?: string; mine: boolean }) {
  const [note, setNote] = useState("");
  const link = () => `${location.origin}${invitePath(code, by)}`;
  const copy = () =>
    navigator.clipboard.writeText(link()).then(
      () => setNote("Link copied. Paste it to your friends."),
      () => setNote(`Your invite code is ${code}.`),
    );
  return (
    <div>
      <div className="flex gap-2.5">
        <button
          type="button"
          className={cn(green, "flex-1")}
          onClick={async () => {
            // The phone's own share sheet; computers mostly don't have one.
            if (!navigator.share || !window.matchMedia("(pointer: coarse)").matches) return copy();
            try {
              await navigator.share({ text: `${mine ? "I’m starting" : "I’m in"} an investment club called ${name}. It’s practice money. You in?`, url: link() });
            } catch (e) {
              if ((e as Error).name !== "AbortError") void copy();
            }
          }}
        >
          Invite friends
        </button>
        <button type="button" onClick={copy} aria-label="Copy invite link" className={cn(round, "size-14 bg-[#23234d]")}>
          <Link2 className="size-[22px]" />
        </button>
      </div>
      <p role="status" className={cn("text-base", SOFT, note && "mt-3")}>
        {note}
      </p>
    </div>
  );
}

const card = "rounded-[28px] bg-[#f1f1f8] p-5";
const h2 = "text-[21px] leading-tight font-semibold tracking-[-0.02em]";

/** "Trading opens soon", or a countdown once there's a date. */
function Opens({ at }: { at?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, [at]);
  if (!at)
    return (
      <section className={cn(card, "flex items-center gap-4")}>
        <span className={cn(NAVY, "flex size-[52px] shrink-0 items-center justify-center rounded-full")}>
          <LogoMark className="h-[27px]" />
        </span>
        <div className="min-w-0">
          <h2 className={h2}>Trading opens soon</h2>
          <p className={cn("mt-1 text-[15px]", MUTE)}>You each get $10,000 to practice.</p>
        </div>
      </section>
    );
  const left = Math.max(0, Math.ceil((Date.parse(at) - now) / 60_000));
  const parts: [number, string][] = [
    [Math.floor(left / 1440), "day"],
    [Math.floor(left / 60) % 24, "hour"],
    [left % 60, "minute"],
  ];
  return (
    <section className={card}>
      <h2 className={h2}>Trading opens in</h2>
      <div className="mt-3.5 grid grid-cols-3 gap-2">
        {parts.map(([n, unit]) => (
          <div key={unit} className="flex flex-col items-center rounded-[18px] bg-white pt-[13px] pb-[11px]">
            <span className="tabular text-[38px] leading-none font-semibold tracking-[-0.04em]">{n}</span>
            <span className={cn("mt-1.5 text-sm", MUTE)}>
              {unit}
              {n !== 1 && "s"}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ChatCard({ clubId, slug, alone }: { clubId: string; slug: string; alone: boolean }) {
  const chats = useChats();
  const messages = (clubChatOf(chats, clubId)?.messages ?? []).filter((m) => m.kind === "msg");
  if (alone && !messages.length)
    return (
      <section className="rounded-[28px] border border-[#dcdcec] px-5 py-[18px]">
        <h2 className={h2}>Club chat</h2>
        <p className={cn("mt-1 text-[15px]", MUTE)}>Opens when your first friend joins.</p>
      </section>
    );
  const since = seenAt(slug);
  const fresh = messages.filter((m) => m.sender !== chats.me && Date.parse(m.at) > since).length;
  return (
    <Link href="/waiting/chat" className="flex flex-col gap-3 rounded-[28px] border border-[#dcdcec] px-5 pt-[18px] pb-5">
      <span className="flex items-center justify-between">
        <span className={h2}>Club chat</span>
        <span className="flex items-center gap-2">
          {fresh > 0 && <span className="rounded-full bg-[#0af97a] px-2.5 py-0.5 text-sm font-semibold">{fresh} new</span>}
          <ChevronRight className="size-5" />
        </span>
      </span>
      {messages.length ? (
        messages.slice(-2).map((m) => {
          const who = m.sender ? chats.people[m.sender] : undefined;
          return (
            <span key={m.id} className="flex items-center gap-2.5">
              <Face name={who?.name ?? "Member"} photo={who?.avatar} className="size-9 text-xs" />
              <span className="min-w-0 truncate rounded-[18px] rounded-bl-[5px] bg-[#f1f1f8] px-3.5 py-2 text-base leading-[1.3]">
                <Clean text={m.body} />
              </span>
            </span>
          );
        })
      ) : (
        <span className={cn("text-[15px]", MUTE)}>Say hi to your club.</span>
      )}
    </Link>
  );
}
