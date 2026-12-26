import {
  Ban,
  Bell,
  DoorOpen,
  Flag,
  Lightbulb,
  Mail,
  Plane,
  Eye,
  MessagesSquare,
  ShieldCheck,
  User,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";
import {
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
  island?: "ProfileSettings" | "SecuritySettings" | "AwaySettings" | "BlockedPeople" | "ModReports" | "ModSignUps" | "ModFeedback" | "ModLaunch";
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
      {
        slug: "blocked",
        title: "Blocked people",
        icon: Ban,
        island: "BlockedPeople",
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
    slug: "club-chat",
    title: "Chat",
    icon: MessagesSquare,
    scope: "club",
    cards: clubChat,
  },
];

/** Not in the list for everyone: moderators get links to these. */
export const reportsSection: SettingsSection = { slug: "reports", title: "Reports", icon: Flag, island: "ModReports" };
export const feedbackSection: SettingsSection = { slug: "feedback", title: "Feedback", icon: Lightbulb, island: "ModFeedback" };
export const signUpsSection: SettingsSection = { slug: "sign-ups", title: "Test sign-ups", icon: Mail, island: "ModSignUps" };

export const launchSection: SettingsSection = { slug: "waiting-room", title: "Waiting room", icon: DoorOpen, island: "ModLaunch" };

export const allSettingsSections = [...settingsGroups.flatMap((g) => g.sections), launchSection, feedbackSection, reportsSection, signUpsSection];

export function getSettingsSection(slug: string) {
  return allSettingsSections.find((s) => s.slug === slug);
}
