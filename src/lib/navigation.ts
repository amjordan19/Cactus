import {
  Activity,
  BriefcaseBusiness,
  Settings,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Primary app navigation, shared by the desktop sidebar and mobile tab bar. */
export const primaryNav: NavItem[] = [
  { href: "/clubs", label: "Clubs", icon: Users },
  { href: "/proposals", label: "Proposals", icon: Vote },
  { href: "/portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
