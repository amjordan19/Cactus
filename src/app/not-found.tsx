import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="That page doesn't exist, or it moved."
      actions={
        <Link href="/clubs" className={buttonClasses("secondary")}>
          Back to clubs
        </Link>
      }
    />
  );
}
