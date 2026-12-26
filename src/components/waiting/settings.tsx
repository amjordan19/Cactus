"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Sheet } from "@/components/club/club-view";
import { DeleteAccountCard, SecuritySettings } from "@/components/settings/account-settings";
import { money, useMoney } from "@/lib/club-server";
import { cn } from "@/lib/cn";
import { CONTACT_EMAIL } from "@/lib/legal";
import { signOut, updateSession, useSession } from "@/lib/session";
import { invitePath, isTestCopy, setClubInfo } from "@/lib/waiting";
import { ClubForm, useClub } from "./room";
import { BackBar, bottomPad, Face, Field, green, MUTE, PhotoButton, Problem, Screen, topPad, useHydrated, Waiting } from "./ui";

const row = "flex min-h-[54px] w-full items-center justify-between gap-3 px-[18px] text-left font-medium";
const arrow = <ChevronRight className="size-[19px] shrink-0 text-[#6c6c8c]" />;

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h2 className={cn("mb-2 ml-1 text-base font-semibold", MUTE)}>{title}</h2>}
      <div className="divide-y divide-[#dcdcec] overflow-hidden rounded-[22px] bg-white">{children}</div>
    </section>
  );
}

/** /waiting/settings: the basics, until trading opens. */
export function WaitingSettings() {
  return (
    <Waiting>
      <Inside />
    </Waiting>
  );
}

function Inside() {
  const router = useRouter();
  const me = useSession();
  const hydrated = useHydrated();
  const { club, about, mine } = useClub();
  const { people } = useMoney();
  const [view, setView] = useState<"list" | "you" | "security" | "club" | "delete">("list");
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!me) return null;
  const page = (title: string, body: ReactNode) => (
    <Screen className={cn(topPad, bottomPad, "gap-5 bg-[#f1f1f8] px-5")}>
      <BackBar title={title} onBack={() => (view === "list" ? router.push("/waiting") : setView("list"))} />
      {body}
    </Screen>
  );
  if (view === "you") return page("Name and photo", <You onDone={() => setView("list")} />);
  if (view === "security") return page("Email and password", <SecuritySettings basic />);
  if (view === "delete") return page("Delete account", <DeleteAccountCard />);
  if (view === "club" && club)
    return page(
      "Your club",
      <ClubForm
        start={{ name: club.name, about, photo: club.photo ?? null }}
        submitLabel="Save"
        onSubmit={async (v) => {
          const failed = await setClubInfo(club.id, v);
          if (!failed) setView("list");
          return failed;
        }}
      />,
    );
  const out = async (to: string) => {
    // Offline, don't wait forever: forget the sign-in on this device and go.
    await Promise.race([signOut().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
    try {
      localStorage.removeItem("cactus.auth");
    } catch {}
    // A full load, so nothing of this account stays in memory.
    location.assign(to);
  };
  return page(
    "Settings",
    <>
      <div className="flex items-center gap-4">
        <Face name={me.name} photo={me.photo ?? people[me.id ?? ""]?.avatar} className="size-[72px] text-2xl" />
        <div className="min-w-0">
          <p className="truncate text-[21px] leading-tight font-semibold tracking-[-0.02em]">{me.name}</p>
          <p className={cn("truncate text-base", MUTE)}>{me.email}</p>
        </div>
      </div>
      <Group title="You">
        <button type="button" className={row} onClick={() => setView("you")}>
          Name and photo {arrow}
        </button>
        <button type="button" className={row} onClick={() => setView("security")}>
          Email and password {arrow}
        </button>
      </Group>
      {club && (
        <Group title="Your club">
          {mine && (
            <button type="button" className={row} onClick={() => setView("club")}>
              Name, photo and description {arrow}
            </button>
          )}
          <Link href="/waiting/another" className={row}>
            Start or join another club {arrow}
          </Link>
          <button type="button" className={row} onClick={() => (setError(""), setLeaving(true))}>
            Leave the club
          </button>
        </Group>
      )}
      <Group title="Help">
        <a href={`mailto:${CONTACT_EMAIL}`} className={row}>
          Email us {arrow}
        </a>
        <Link href="/terms" className={row}>
          Terms {arrow}
        </Link>
        <Link href="/privacy" className={row}>
          Privacy {arrow}
        </Link>
      </Group>
      <Group>
        <button type="button" className={row} onClick={() => out("/start")}>
          Sign out
        </button>
        <button type="button" className={cn(row, "text-[#c90d25]")} onClick={() => setView("delete")}>
          Delete account
        </button>
      </Group>
      {hydrated && isTestCopy() && (
        <Group title="Only in this test version">
          {club && (
            <button type="button" className={row} onClick={() => out(invitePath(club.code, me.handle))}>
              Open your invite as a new person {arrow}
            </button>
          )}
          <button type="button" className={row} onClick={() => out("/start")}>
            Start over as a new person {arrow}
          </button>
        </Group>
      )}
      {leaving && club && (
        <Sheet title={`Leave ${club.name}?`} onClose={() => setLeaving(false)}>
          <p className="text-[17px]">You’ll need an invite to come back.</p>
          <Problem text={error} />
          <button
            type="button"
            disabled={busy}
            className="mt-5 h-14 w-full rounded-full bg-[#c90d25] text-lg font-semibold text-white disabled:opacity-60"
            onClick={async () => {
              setBusy(true);
              const r = await money.leave(club.slug);
              setBusy(false);
              if (r.error) return setError(r.error);
              router.push("/waiting");
            }}
          >
            {busy ? "Leaving…" : "Leave the club"}
          </button>
        </Sheet>
      )}
    </>,
  );
}

function You({ onDone }: { onDone: () => void }) {
  const me = useSession();
  const [name, setName] = useState(me?.name ?? "");
  const [photo, setPhoto] = useState(me?.photo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const small = "flex h-11 items-center rounded-full border border-[#b9b9d0] bg-white px-5 text-base font-semibold whitespace-nowrap";
  return (
    <form
      noValidate
      className="flex flex-1 flex-col gap-[22px]"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Enter your name.");
        setBusy(true);
        const failed = await updateSession({ name: name.trim(), photo });
        setBusy(false);
        if (failed) return setError("That didn’t save. Try again.");
        onDone();
      }}
    >
      <div className="flex items-center gap-[18px]">
        <Face name={name || "?"} photo={photo} className="size-[104px] text-[36px]" />
        <PhotoButton onPhoto={setPhoto} onError={setError} className={small}>
          {photo ? "Change photo" : "Add a photo"}
        </PhotoButton>
        {photo && (
          <button type="button" onClick={() => setPhoto(undefined)} className="h-11 font-semibold">
            Remove
          </button>
        )}
      </div>
      <Field label="Name" autoComplete="name" maxLength={40} value={name} onChange={(e) => (setName(e.target.value), setError(""))} />
      <Problem text={error} />
      <div className="flex-1" />
      <button type="submit" disabled={busy} className={green}>
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
