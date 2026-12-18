import {
  Bell,
  Plane,
  Eye,
  Landmark,
  MessagesSquare,
  ShieldCheck,
  User,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";
import {
  clubCash,
  clubChat,
  clubMembers,
  clubVoting,
  individualDisplay,
  individualNotifications,
  type SettingsCard,
} from "./settings-schema";

/**
 * Settings registry. Each entry becomes a route at /settings/<slug> and a
 * link in the settings navigation. A section shows its schema cards if it
 * has them, otherwise its planned items as "Coming soon" placeholders.
 */
export type SettingsSection = {
  slug: string;
  title: string;
  description?: string;
  icon: LucideIcon;
  /** Club rules apply to a club, not just you. */
  scope?: "club";
  cards?: SettingsCard[];
  /** A custom client form instead of cards. */
  island?: "ProfileSettings" | "SecuritySettings" | "AwaySettings";
  planned?: { label: string; description: string }[];
};

export type SettingsGroup = {
  label: string;
  sections: SettingsSection[];
};

export const settingsGroups: SettingsGroup[] = [
  {
    label: "Individual settings",
    sections: [
      {
        slug: "notifications",
        title: "Notifications",
        icon: Bell,
        cards: individualNotifications,
      },
      {
        slug: "display",
        title: "Display",
        icon: Eye,
        cards: individualDisplay,
      },
      {
        slug: "away",
        title: "Away",
        icon: Plane,
        island: "AwaySettings",
      },
    ],
  },
  {
    label: "Account",
    sections: [
      {
        slug: "profile",
        title: "Profile",
        icon: User,
        island: "ProfileSettings",
      },
      {
        slug: "security",
        title: "Sign-in & security",
        icon: ShieldCheck,
        island: "SecuritySettings",
      },
    ],
  },
];

/** Club rules. Each club has its own copy, at /clubs/<club>/settings. */
export const clubSettingsSections: SettingsSection[] = [
  {
    slug: "voting",
    title: "Voting",
    icon: Vote,
    scope: "club",
    cards: clubVoting,
  },
  {
    slug: "members",
    title: "Members and privacy",
    icon: Users,
    scope: "club",
    cards: clubMembers,
  },
  {
    slug: "cash",
    title: "Club cash",
    icon: Landmark,
    scope: "club",
    cards: clubCash,
  },
  {
    slug: "club-chat",
    title: "Chat",
    icon: MessagesSquare,
    scope: "club",
    cards: clubChat,
  },
];

export const allSettingsSections = settingsGroups.flatMap((g) => g.sections);

export function getSettingsSection(slug: string) {
  return allSettingsSections.find((s) => s.slug === slug);
}
