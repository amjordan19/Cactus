"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, ChevronRight, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { backendOn, friendlyError, supabase } from "@/lib/backend";
import { deleteAccount } from "@/lib/safety";
import { refreshProfile, updateSession, useSession } from "@/lib/session";

/*
 * Account settings. With the server on, name, handle and photo save to your
 * profile, and email, password and two-factor go through Supabase Auth. In
 * the mockup everything stays in the session on this device and passwords
 * are only checked for form.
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
      <Card title="Photo">
        <div className="flex items-center gap-4">
          <MyAvatar />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className={cn(secondary, "inline-flex items-center gap-1.5")}>
              <Camera className="size-4" /> {s.photo ? "Change photo" : "Add photo"}
            </button>
            {s.photo && (
              <button
                type="button"
                onClick={async () => {
                  const err = await updateSession({ photo: undefined });
                  setMsg(err ? { ok: false, text: friendlyError({ message: err }), where: "photo" } : { ok: true, text: "Photo removed", where: "photo" });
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
                const err = await updateSession({ photo: await toSquare(f) });
                setMsg(err ? { ok: false, text: friendlyError({ message: err }), where: "photo" } : { ok: true, text: "Photo updated", where: "photo" });
              } catch {
                setMsg({ ok: false, text: "That image couldn't be opened.", where: "photo" });
              }
            }}
          />
        </div>
        {msg?.where === "photo" && (msg.ok ? <Done text={msg.text} /> : <p className="mt-2 text-sm text-loss">{msg.text}</p>)}
      </Card>
      <Card title="Display name">
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!changed) return;
            const err = await updateSession({ name: draft.trim() });
            if (err) return setMsg({ ok: false, text: friendlyError({ message: err }), where: "name" });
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
        {msg?.where === "name" && (msg.ok ? <Done text={msg.text} /> : <p className="mt-2 text-sm text-loss">{msg.text}</p>)}
      </Card>
      {s.handle && <HandleCard handle={s.handle} />}
      <PrivateCard on={!!s.private} />
    </div>
  );
}

/** Private profile: others can't see your followers, following or clubs. */
function PrivateCard({ on }: { on: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <section className="rounded-card border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">Private profile</h3>
          <p className="mt-0.5 text-xs text-subtle">Hides your followers, following and clubs.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Private profile"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const e = await updateSession({ private: !on });
            setBusy(false);
            setErr(e ? friendlyError({ message: e }) : null);
          }}
          className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60", on ? "bg-gain" : "bg-border-strong")}
        >
          <span className={cn("absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform", on && "translate-x-5")} />
        </button>
      </div>
      {err && <p className="mt-2 text-sm text-loss">{err}</p>}
    </section>
  );
}

/** Your @handle: how people find and mention you. */
function HandleCard({ handle }: { handle: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const v = (draft ?? handle).toLowerCase();
  const valid = /^[a-z0-9_]{3,20}$/.test(v);
  return (
    <Card title="Handle" note="Letters, numbers and _">
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return setMsg({ ok: false, text: "Use 3 to 20 letters, numbers or _." });
          const err = await updateSession({ handle: v });
          if (err)
            return setMsg({ ok: false, text: /duplicate|unique/i.test(err) ? "That handle is taken." : /policy/i.test(err) ? "That handle isn't available." : friendlyError({ message: err }) });
          setDraft(null);
          setMsg({ ok: true, text: "Handle saved" });
        }}
      >
        <div className="relative w-full">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-subtle">@</span>
          <input
            value={draft ?? handle}
            maxLength={20}
            autoCapitalize="none"
            onChange={(e) => (setDraft(e.target.value.replace(/\s/g, "")), setMsg(null))}
            aria-label="Handle"
            className={cn(field, "pl-8")}
          />
        </div>
        <button type="submit" disabled={v === handle} className={primary}>
          Save
        </button>
      </form>
      {msg && (msg.ok ? <Done text={msg.text} /> : <p className="mt-2 text-sm text-loss">{msg.text}</p>)}
    </Card>
  );
}

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/** Email, password and two-factor. */
export function SecuritySettings() {
  const s = useSession();
  const [email, setEmail] = useState<string | null>(null);
  const [emailMsg, setEmailMsg] = useState<string | null>(null);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [pw, setPw] = useState<{ cur: string; next: string; again: string } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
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
      <Card title="Email">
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
            onSubmit={async (e) => {
              e.preventDefault();
              const v = email.trim().toLowerCase();
              if (!emailOk(v)) return setEmailMsg("bad");
              if (backendOn) {
                const { error } = await supabase().auth.updateUser({ email: v });
                if (error) return setEmailErr(friendlyError(error));
                setEmail(null);
                setEmailMsg(`Check ${v} (and your current inbox) for a link to confirm the change`);
                return;
              }
              void updateSession({ email: v });
              setEmail(null);
              setEmailMsg("Email updated");
            }}
          >
            <input
              value={email}
              onChange={(e) => (setEmail(e.target.value), setEmailMsg(null), setEmailErr(null))}
              type="email"
              aria-label="New email"
              autoFocus
              className={cn(field, emailMsg === "bad" && "border-loss")}
            />
            {emailMsg === "bad" && <p className="mt-2 text-sm text-loss">Enter a valid email.</p>}
            {emailErr && <p className="mt-2 text-sm text-loss">{emailErr}</p>}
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

      <Card title="Password" note="At least 8 characters.">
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
            onSubmit={async (e) => {
              e.preventDefault();
              if (pwError) return setPwMsg({ ok: false, text: pwError });
              if (backendOn) {
                const { error } = await supabase().auth.updateUser({ password: pw.next, current_password: pw.cur });
                if (error) return setPwMsg({ ok: false, text: friendlyError(error) });
              }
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

      <TwoFactorCard on={!!s.twoFactor} />
      {backendOn && s.id && <DeleteAccountCard />}
    </div>
  );
}

/** Deletes your account for good, once you've typed your password. */
function DeleteAccountCard() {
  const [pw, setPw] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Card title="Delete account">
      {pw === null ? (
        <button type="button" onClick={() => setPw("")} className={cn(secondary, "text-loss")}>
          Delete account
        </button>
      ) : (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!pw) return setError("Enter your password.");
            setBusy(true);
            const failed = await deleteAccount(pw);
            if (!failed) return; // The app starts over at the opening screen.
            setBusy(false);
            setError(failed);
          }}
        >
          <p className="text-sm text-muted">This deletes your profile, posts, messages and portfolio, and takes you out of your clubs. It can&apos;t be undone.</p>
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            aria-label="Your password"
            autoFocus
            value={pw}
            onChange={(e) => (setPw(e.target.value), setError(""))}
            className={field}
          />
          {error && <p className="text-sm text-loss">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="rounded-full bg-loss px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 dark:text-black">
              {busy ? "Deleting…" : "Delete for good"}
            </button>
            <button type="button" disabled={busy} onClick={() => (setPw(null), setError(""))} className={secondary}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}

/**
 * Two-factor with an authenticator app. With the server on, Supabase makes a
 * real setup key and QR code and checks the codes; in the mockup a sample key
 * is shown and any 6 digits work.
 */
function TwoFactorCard({ on }: { on: boolean }) {
  const [tfa, setTfa] = useState<"idle" | "setup" | "off">("idle");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setErr("");
    if (!backendOn) return setTfa("setup");
    setBusy(true);
    const sb = supabase();
    // Clear any half-finished setup first, so a new key can be made.
    const { data: list } = await sb.auth.mfa.listFactors();
    for (const f of list?.all ?? []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `Cactus ${Date.now()}` });
    setBusy(false);
    if (error || !data) return setErr(friendlyError(error));
    setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    setTfa("setup");
  };

  const cancel = async () => {
    if (backendOn && setup) void supabase().auth.mfa.unenroll({ factorId: setup.id });
    setSetup(null);
    setTfa("idle");
    setCode("");
    setErr("");
  };

  const confirm = async () => {
    if (backendOn && setup) {
      setBusy(true);
      const { error } = await supabase().auth.mfa.challengeAndVerify({ factorId: setup.id, code });
      setBusy(false);
      if (error) return setErr(friendlyError(error));
      await refreshProfile();
    } else void updateSession({ twoFactor: true });
    setSetup(null);
    setTfa("idle");
    setCode("");
  };

  const turnOff = async () => {
    if (backendOn) {
      setBusy(true);
      const sb = supabase();
      const { data: list } = await sb.auth.mfa.listFactors();
      for (const f of list?.all ?? []) {
        const { error } = await sb.auth.mfa.unenroll({ factorId: f.id });
        if (error) {
          setBusy(false);
          return setErr(friendlyError(error));
        }
      }
      setBusy(false);
      await refreshProfile();
    } else void updateSession({ twoFactor: false });
    setTfa("idle");
  };

  return (
    <Card title="Two-factor authentication" note="Ask for a code when you sign in.">
      {tfa === "setup" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void confirm();
          }}
        >
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>Open an authenticator app (Google Authenticator, 1Password, Authy).</li>
            <li>
              {setup ? "Scan this code, or add an account with the setup key" : "Add an account with this setup key"}:{" "}
              <span className="font-mono font-semibold break-all text-foreground">{setup ? setup.secret : "CACT US2F A7KQ 9XLM"}</span>
            </li>
            <li>Enter the 6-digit code it shows.</li>
          </ol>
          {setup && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={setup.qr} alt="QR code for your authenticator app" className="mt-3 size-40 rounded-lg bg-white p-2" />
          )}
          <div className="mt-3 flex gap-2">
            <input
              value={code}
              onChange={(e) => (setCode(e.target.value.replace(/\D/g, "").slice(0, 6)), setErr(""))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              aria-label="6-digit code"
              className={cn(field, "max-w-40 font-mono tracking-[0.3em]")}
            />
            <button type="submit" disabled={code.length !== 6 || busy} className={primary}>
              Turn on
            </button>
            <button type="button" onClick={cancel} className={secondary}>
              Cancel
            </button>
          </div>
        </form>
      ) : tfa === "off" ? (
        <div>
          <p className="text-sm">Turn off two-factor? Signing in will only need your password.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} onClick={turnOff} className={cn(primary, "bg-loss text-white")}>
              Turn off
            </button>
            <button type="button" onClick={() => (setTfa("idle"), setErr(""))} className={secondary}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className={cn("inline-flex items-center gap-1.5 text-[15px]", on && "text-gain")}>
            {on && <ShieldCheck className="size-4" />} {on ? "On" : "Off"}
          </p>
          <button type="button" disabled={busy} onClick={() => (on ? setTfa("off") : void start())} className={on ? secondary : primary}>
            {on ? "Turn off" : "Turn on"}
          </button>
        </div>
      )}
      {err && <p className="mt-2 text-sm text-loss">{err}</p>}
    </Card>
  );
}
