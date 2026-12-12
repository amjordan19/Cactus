import { Island } from "@/components/islands/island";
import { LogoMark } from "@/components/brand/logo";

export const metadata = { title: "Sign in" };

/** Sign in or create an account. Navy brand panel beside the form on wide screens. */
export default function LoginPage() {
  return (
    <div className="flex min-h-dvh">
      <aside className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <span className="flex items-center gap-2.5">
          <LogoMark className="h-8" />
          <span className="text-xl font-semibold tracking-tight">Cactus</span>
        </span>
        <div className="max-w-md">
          <p className="text-4xl leading-tight font-semibold tracking-tight text-balance">
            Money doesn&apos;t grow on trees, it grows on Cactus.
          </p>
          <p className="mt-4 text-white/60">Start a club, pitch a trade, vote on it together. Paper trading, so you learn without risking real money.</p>
        </div>
        <svg viewBox="275 125 450 750" className="pointer-events-none absolute -right-24 -bottom-40 h-[560px] w-auto opacity-[0.07]" aria-hidden="true">
          <rect x="275" y="401" width="124" height="310" rx="37" fill="#fff" />
          <rect x="438" y="125" width="124" height="750" rx="37" fill="#fff" />
          <rect x="601" y="275" width="124" height="311" rx="37" fill="#fff" />
        </svg>
      </aside>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <Island name="LoginForm" props={{}} className="block w-full max-w-sm" />
      </main>
    </div>
  );
}
