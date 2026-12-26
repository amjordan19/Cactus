import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";

/** For addresses that match no page. Anyone can land here, so it shows nothing of the app. */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <LogoMark className="h-12" />
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <Link href="/welcome" className={buttonClasses("secondary")}>
        Go to Cactus
      </Link>
    </main>
  );
}
