import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AppShell>
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="That page doesn't exist, or it moved."
      actions={
        <Link href="/individual" className={buttonClasses("secondary")}>
          Back to Home
        </Link>
      }
    />
    </AppShell>
  );
}
