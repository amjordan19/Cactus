import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsNav } from "@/components/settings/settings-nav";
import { Island } from "@/components/islands/island";

export default function SettingsLayout({
  children,
}: LayoutProps<"/settings">) {
  return (
    <>
      <PageHeader
        title="Settings"
      />
      <div className="grid gap-8 lg:grid-cols-[220px_1fr] lg:gap-12">
        <Suspense>
          <SettingsNav footer={<Island name="SignOut" props={{}} className="block" />} />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
