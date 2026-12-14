"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, ChevronRight, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { updateSession, useSession } from "@/lib/session";

/*
 * Account settings, front end only: everything is saved in the session on
 * this device (cactus.session.v1). Passwords are checked for form but never
 * stored; real accounts will move all of this to the server.
 */

const field =
  "h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-[15px] outline-none focus:border-accent";
const primary =
  "rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition hover:brightness-110 disabled:opacity-40";
const secondary = "rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-raised";

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-card border border-border bg-surface p-4 sm:p-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      {note && <p className="mt-0.5 text-xs text-subtle">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Done({ text }: { text: string }) {
  return (
    <p role="status" className="mt-2 inline-flex items-center gap-1.5 text-sm text-gain">
      <CheckCircle2 className="size-4" /> {text}
    </p>
  );
}

function SignedOut() {
  return <p className="rounded-card border border-dashed border-border-strong px-6 py-10 text-center text-sm text-muted">Sign in to change your account.</p>;
}

/** Crops the middle square of an image and shrinks it to 192px, as a JPEG data URL. */
function toSquare(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const c = document.createElement("canvas");
      c.width = c.height = 192;
      c.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

export function MyAvatar({ size = "size-16 text-xl" }: { size?: string }) {
  const s = useSession();
  if (s?.photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={s.photo} alt="" className={cn("shrink-0 rounded-full object-cover", size)} />;
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-navy font-semibold text-white dark:bg-surface-raised dark:text-foreground", size)}>
      {(s?.name || "Me")[0].toUpperCase()}
    </span>
  );
}

/** Display name and photo. */
export function ProfileSettings() {
  const s = useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; where: "photo" | "name" } | null>(null);
  if (!s) return <SignedOut />;
  const draft = name ?? s.name;
  const changed = draft.trim() !== s.name && draft.trim().length > 0;
  return (
    <div className="space-y-4">
      <Link
        href="/people/you"
        className="flex items-center justify-between rounded-card border border-border bg-surface px-5 py-4 text-sm font-semibold hover:bg-surface-raised/60"
      >
        View your profile
        <ChevronRight className="size-4 text-muted" />
      </Link>
      <Card title="Photo" note="Shown on your profile, posts and votes.">
        <div className="flex items-center gap-4">
          <MyAvatar />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className={cn(secondary, "inline-flex items-center gap-1.5")}>
              <Camera className="size-4" /> {s.photo ? "Change photo" : "Add photo"}
            </button>
            {s.photo && (
              <button
                type="button"
                onClick={() => {
                  updateSession({ photo: undefined });
                  setMsg({ ok: true, text: "Photo removed", where: "photo" });
                }}
                className={cn(secondary, "text-loss")}
              >
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            aria-label="Choose a photo"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (!f.type.startsWith("image/")) return setMsg({ ok: false, text: "Pick an image file.", where: "photo" });
              try {
                updateSession({ photo: await toSquare(f) });
                setMsg({ ok: true, text: "Photo updated", where: "photo" });
              } catch {
                setMsg({ ok: false, text: "That image couldn't be opened.", where: "photo" });
              }
            }}
          />
        </div>
        {msg?.where === "photo" && (msg.ok ? <Done text={msg.text} /> : <p className="mt-2 text-sm text-loss">{msg.text}</p>)}
      </Card>
      <Card title="Display name" note="How clubmates and other people see you.">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!changed) return;
            updateSession({ name: draft.trim() });
            setName(null);
            setMsg({ ok: true, text: "Name saved", where: "name" });
          }}
        >
          <input
            value={draft}
            maxLength={40}
            onChange={(e) => {
              setName(e.target.value);
              setMsg(null);
            }}
            aria-label="Display name"
            className={field}
          />
          <button type="submit" disabled={!changed} className={primary}>
            Save
          </button>
        </form>
        {msg?.where === "name" && <Done text={msg.text} />}
      </Card>
    </div>
  );
}

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/** Email, password and two-factor. */
export function SecuritySettings() {
  const s = useSession();
  const [email, setEmail] = useState<string | null>(null);
  const [emailMsg, setEmailMsg] = useState<string | null>(null);
  const [pw, setPw] = useState<{ cur: string; next: string; again: string } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [tfa, setTfa] = useState<"idle" | "setup" | "off">("idle");
  const [code, setCode] = useState("");
  if (!s) return <SignedOut />;

  const pwError = !pw
    ? null
    : !pw.cur
      ? "Enter your current password."
      : pw.next.length < 8
        ? "New password needs at least 8 characters."
        : pw.next === pw.cur
          ? "Pick a password you haven't used here."
          : pw.next !== pw.again
            ? "The new passwords don't match."
            : null;

  return (
    <div className="space-y-4">
      <Card title="Email" note="Used to sign in and for notices.">
        {email === null ? (
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[15px]">{s.email}</p>
            <button type="button" onClick={() => (setEmail(s.email), setEmailMsg(null))} className={secondary}>
              Change
            </button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const v = email.trim().toLowerCase();
              if (!emailOk(v)) return setEmailMsg("bad");
              updateSession({ email: v });
              setEmail(null);
              setEmailMsg("Email updated");
            }}
          >
            <input
              value={email}
              onChange={(e) => (setEmail(e.target.value), setEmailMsg(null))}
              type="email"
              aria-label="New email"
              autoFocus
              className={cn(field, emailMsg === "bad" && "border-loss")}
            />
            {emailMsg === "bad" && <p className="mt-2 text-sm text-loss">Enter a valid email.</p>}
            <div className="mt-3 flex gap-2">
              <button type="submit" disabled={!email.trim() || email.trim().toLowerCase() === s.email} className={primary}>
                Save
              </button>
              <button type="button" onClick={() => setEmail(null)} className={secondary}>
                Cancel
              </button>
            </div>
          </form>
        )}
        {email === null && emailMsg && emailMsg !== "bad" && <Done text={emailMsg} />}
      </Card>

      <Card title="Password" note="Not saved yet: passwords will be checked once Cactus has real accounts.">
        {pw === null ? (
          <>
            <button type="button" onClick={() => (setPw({ cur: "", next: "", again: "" }), setPwMsg(null))} className={secondary}>
              Change password
            </button>
            {pwMsg?.ok && <Done text={pwMsg.text} />}
          </>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (pwError) return setPwMsg({ ok: false, text: pwError });
              setPw(null);
              setPwMsg({ ok: true, text: "Password changed" });
            }}
          >
            <input type="password" autoComplete="current-password" placeholder="Current password" aria-label="Current password" value={pw.cur} onChange={(e) => (setPw({ ...pw, cur: e.target.value }), setPwMsg(null))} className={field} />
            <input type="password" autoComplete="new-password" placeholder="New password (8+ characters)" aria-label="New password" value={pw.next} onChange={(e) => (setPw({ ...pw, next: e.target.value }), setPwMsg(null))} className={field} />
            <input type="password" autoComplete="new-password" placeholder="New password again" aria-label="New password again" value={pw.again} onChange={(e) => (setPw({ ...pw, again: e.target.value }), setPwMsg(null))} className={field} />
            {pwMsg && !pwMsg.ok && <p className="text-sm text-loss">{pwMsg.text}</p>}
            <div className="flex gap-2 pt-1">
              <button type="submit" className={primary}>
                Change password
              </button>
              <button type="button" onClick={() => (setPw(null), setPwMsg(null))} className={secondary}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </Card>

      <Card title="Two-factor authentication" note="Ask for a code from an authenticator app when you sign in.">
        {tfa === "setup" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateSession({ twoFactor: true });
              setTfa("idle");
              setCode("");
            }}
          >
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
              <li>Open an authenticator app (Google Authenticator, 1Password, Authy).</li>
              <li>
                Add an account with this setup key: <span className="font-mono font-semibold text-foreground">CACT US2F A7KQ 9XLM</span>
              </li>
              <li>Enter the 6-digit code it shows.</li>
            </ol>
            <div className="mt-3 flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                placeholder="123456"
                aria-label="6-digit code"
                className={cn(field, "max-w-40 font-mono tracking-[0.3em]")}
              />
              <button type="submit" disabled={code.length !== 6} className={primary}>
                Turn on
              </button>
              <button type="button" onClick={() => (setTfa("idle"), setCode(""))} className={secondary}>
                Cancel
              </button>
            </div>
            <p className="mt-2 text-xs text-subtle">Sample setup: any 6 digits work until real accounts exist.</p>
          </form>
        ) : tfa === "off" ? (
          <div>
            <p className="text-sm">Turn off two-factor? Signing in will only need your password.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => (updateSession({ twoFactor: false }), setTfa("idle"))} className={cn(primary, "bg-loss text-white")}>
                Turn off
              </button>
              <button type="button" onClick={() => setTfa("idle")} className={secondary}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className={cn("inline-flex items-center gap-1.5 text-[15px]", s.twoFactor && "text-gain")}>
              {s.twoFactor && <ShieldCheck className="size-4" />} {s.twoFactor ? "On" : "Off"}
            </p>
            <button type="button" onClick={() => setTfa(s.twoFactor ? "off" : "setup")} className={s.twoFactor ? secondary : primary}>
              {s.twoFactor ? "Turn off" : "Turn on"}
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
