import {
  MessagesSquare,
  Settings,
  User,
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
  { href: "/individual", label: "Individual", icon: User },
  { href: "/clubs", label: "Clubs", icon: Users },
  { href: "/proposals", label: "Proposals", icon: Vote },
  { href: "/social", label: "Social", icon: MessagesSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
