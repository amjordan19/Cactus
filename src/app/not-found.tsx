import { AppShell } from "@/components/layout/app-shell";
import { PageNotFound } from "@/components/layout/page-not-found";

/** For addresses that match no page: nothing else draws the app frame here. */
export default function NotFound() {
  return (
    <AppShell>
      <PageNotFound />
    </AppShell>
  );
}
