"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { joinTest } from "@/lib/signups";

const pill = "inline-flex min-h-[54px] flex-[1_0_auto] items-center justify-center rounded-full px-[26px] text-[17px] font-semibold disabled:opacity-60";
const green = "bg-[#0af97a] text-[#03031c] hover:bg-[#5cffab]";
const small = "text-base leading-[1.45] text-[#c9cbe6]";

/** The email form, then your own link to send to friends. */
export function SignUp({ invited }: { invited: boolean }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");

  if (link) return <Invite link={link} />;
  return (
    <form
      className="flex max-w-[500px] flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const from = invited ? window.location.pathname.split("/").filter(Boolean).pop() : undefined;
        const r = await joinTest(email, from);
        setBusy(false);
        if ("error" in r) setError(r.error);
        else setLink(`${window.location.origin}/join/${r.code}`);
      }}
    >
      <label htmlFor="email" className="text-[17px] font-medium">
        Where should we send your invite?
      </label>
      <div className="flex flex-wrap gap-2.5">
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="Your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby="email-note"
          className="min-h-[54px] min-w-0 flex-[1_1_240px] rounded-full bg-white px-[22px] text-[17px] text-[#03031c] placeholder:text-[#5d5d7f]"
        />
        <button type="submit" disabled={busy} className={cn(pill, green)}>
          {busy ? "Signing you up…" : "Join the test"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-base font-medium text-[#ff9aa0]">
          {error}
        </p>
      )}
      <p id="email-note" className={cn(small, "mt-0.5 text-pretty")}>
        {invited ? "We’ll save that your friend invited you." : "You can invite friends after, if you want."} We only email you about Cactus.{" "}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-white">
          Privacy Policy
        </Link>
      </p>
    </form>
  );
}

const MESSAGE = "I’m testing an app for investing with friends. Want to start a club?";

function Invite({ link }: { link: string }) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const { host, pathname: path } = new URL(link);
  return (
    <div className="flex max-w-[500px] flex-col gap-[18px]">
      <div role="status" className="flex flex-col gap-1.5">
        <strong className="text-[26px] leading-[1.15] font-semibold tracking-[-0.02em]">You’re signed up.</strong>
        <span className="text-lg leading-[1.45] text-pretty text-[#c9cbe6]">If you want to bring friends, send them your link.</span>
      </div>
      <div className="max-w-[360px] self-end rounded-[22px] rounded-br-md bg-white px-[18px] py-3.5 text-[17px] leading-[1.35] font-medium text-[#03031c]">
        {MESSAGE}
        <span className="mt-1 block break-words underline underline-offset-[3px] select-all">
          {host}
          <wbr />
          {path}
        </span>
      </div>
      <div className="flex flex-wrap gap-2.5">
        {/* Phones only: a computer often has nothing to open a text with. */}
        <a href={`sms:?&body=${encodeURIComponent(`${MESSAGE} ${link}`)}`} className={cn(pill, green, "pointer-fine:hidden")}>
          Text your friends
        </a>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard.writeText(link).then(
              () => setCopied("yes"),
              () => setCopied("no"),
            )
          }
          className={cn(pill, "border border-[#5a5a8c] hover:bg-white/10 pointer-fine:border-0 pointer-fine:bg-[#0af97a] pointer-fine:text-[#03031c] pointer-fine:hover:bg-[#5cffab]")}
        >
          {copied === "yes" ? "Copied" : "Copy the link"}
        </button>
      </div>
      <p role="status" className={cn(small, !copied && "sr-only")}>
        {copied === "yes" && "Paste it anywhere to share it."}
        {copied === "no" && "Copying didn’t work. Press and hold the link above instead."}
      </p>
    </div>
  );
}
