"use client";

import Link from "next/link";
import { MyAvatar } from "@/components/settings/account-settings";

/** Your picture at the top of Social: opens your own profile. */
export function MyProfileLink() {
  return (
    <Link
      href="/people/you"
      className="flex items-center gap-2 rounded-full border border-border py-1 pr-3.5 pl-1 text-sm font-semibold hover:bg-surface-raised"
    >
      <MyAvatar size="size-8 text-xs" />
      Your profile
    </Link>
  );
}
