import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsNav } from "@/components/settings/settings-nav";

export default function SettingsLayout({
  children,
}: LayoutProps<"/settings">) {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Your own account and preferences. Each club's rules are in that club's settings."
      />
      <div className="grid gap-8 lg:grid-cols-[220px_1fr] lg:gap-12">
        <Suspense>
          <SettingsNav />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
