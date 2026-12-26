"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { friendlyError, supabase } from "@/lib/backend";
import { LEGAL_VERSION } from "@/lib/legal";
import { refreshProfile, useSession } from "@/lib/session";
import { homePath, keepInvite, keepPhoto, markStart, type Invite } from "@/lib/waiting";
import { Brand, Face, Field, green, h1, MUTE, NAVY, PhotoButton, Problem, round, Screen, topPad, useHydrated } from "./ui";

/** Making an account, from the website or from a friend's invite. */
export function MakeAccount({ invite, path }: { invite?: Invite; path?: string }) {
  const router = useRouter();
  const [photo, setPhoto] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(markStart, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const mail = email.trim();
    if (!name.trim()) return setError("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError("Enter a valid email.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    if (!agreed) return setError("Check the box to agree first.");
    setBusy(true);
    setError("");
    if (photo) keepPhoto(mail, photo);
    const { data, error } = await supabase().auth.signUp({
      email: mail,
      password,
      options: { data: { name: name.trim(), terms: LEGAL_VERSION, waiting: true }, emailRedirectTo: `${location.origin}${path ?? "/waiting"}` },
    });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error));
    }
    if (!data.session) {
      setBusy(false);
      return setSent(true);
    }
    await refreshProfile();
    // From an invite, the page itself moves on to the club.
    if (!path) router.replace(homePath());
  };

  if (sent)
    return (
      <Screen navy className={cn(topPad, "px-6")}>
        <Brand />
        <div className="flex flex-1 flex-col justify-center gap-4 pb-28">
          <h1 className={cn(h1, "text-[40px]")}>Check your email</h1>
          <p className="text-lg text-[#c9cbe6]">
            Tap the link we sent to <span className="break-words text-white">{email.trim()}</span>.
          </p>
        </div>
      </Screen>
    );

  return (
    <Screen>
      <div className={cn(NAVY, topPad, "flex flex-col gap-4 px-6 pb-5 sm:rounded-b-[36px]")}>
        <Brand />
        {invite && (
          <div className="flex items-center gap-3.5">
            {invite.by && <Face name={invite.by.name} photo={invite.by.photo} className="size-[60px] text-xl" />}
            <p className="min-w-0 text-[21px] leading-tight font-semibold tracking-[-0.02em]">
              {invite.by ? `${invite.by.name} invited you to` : "You’re invited to"}
              <span className="block truncate">{invite.name}</span>
            </p>
          </div>
        )}
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-6 pt-6 pb-8">
        <div className="flex items-center justify-between gap-4">
          <h1 className={cn(h1, "text-[30px] whitespace-nowrap max-[359px]:text-2xl")}>Make your account</h1>
          <PhotoButton label={photo ? "Change your photo" : "Add your photo"} onPhoto={setPhoto} onError={setError} className={cn(round, "size-[60px] overflow-hidden bg-[#f1f1f8]")}>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" className="size-full object-cover" />
            ) : (
              <Camera className="size-[25px]" strokeWidth={1.8} />
            )}
          </PhotoButton>
        </div>
        <Field label="Name" placeholder="Your name" autoComplete="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email" type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="relative">
          <Field label="Password" type={show ? "text" : "password"} placeholder="At least 8 characters" autoComplete="new-password" className="pr-12" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className={cn("absolute right-0.5 bottom-0 flex h-[50px] w-12 items-center justify-center", MUTE)}>
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
        <label className={cn("flex min-h-11 items-center gap-[11px] text-[15px]", MUTE)}>
          <input type="checkbox" checked={agreed} onChange={(e) => (setAgreed(e.target.checked), setError(""))} className="size-[22px] shrink-0 accent-[#03031c]" />
          <span>
            I’m 18+ and accept the{" "}
            <Link href="/terms" target="_blank" className="text-[#03031c] underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="text-[#03031c] underline">
              Privacy
            </Link>
            .
          </span>
        </label>
        <Problem text={error} />
        <button type="submit" disabled={busy} className={green}>
          {busy ? "One moment…" : "Create account"}
        </button>
        <p className={cn("flex items-center justify-center gap-1.5 text-base", MUTE)}>
          Have an account?
          <Link href="/login" onClick={() => path && keepInvite(path)} className="flex min-h-11 items-center font-semibold text-[#03031c] underline">
            Sign in
          </Link>
        </p>
      </form>
    </Screen>
  );
}

/** /start: make an account, or straight on if you're signed in. */
export function Start() {
  const router = useRouter();
  const hydrated = useHydrated();
  const me = useSession();
  const away = hydrated && !!me?.id;
  useEffect(() => {
    if (away) router.replace(homePath());
  }, [away, router]);
  return <MakeAccount />;
}
