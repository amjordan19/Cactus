import {
  BriefcaseBusiness,
  Eye,
  Landmark,
  MessageCircle,
  MessagesSquare,
  ShieldCheck,
  ShoppingCart,
  User,
  Vote,
  type LucideIcon,
} from "lucide-react";
import {
  clubChat,
  clubGeneral,
  clubPurchasing,
  clubVoting,
  individualChat,
  individualTrading,
  individualVisual,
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
  description: string;
  icon: LucideIcon;
  /** Club rules apply to a club, not just you. */
  scope?: "club";
  cards?: SettingsCard[];
  /** A custom client form instead of cards. */
  island?: "ProfileSettings" | "SecuritySettings";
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
        slug: "trading",
        title: "Trading",
        description: "Margin, options and alerts.",
        icon: BriefcaseBusiness,
        cards: individualTrading,
      },
      {
        slug: "chat",
        title: "Chat",
        description: "Notifications and filter.",
        icon: MessageCircle,
        cards: individualChat,
      },
      {
        slug: "visual",
        title: "Visual",
        description: "Light or dark, and colorblind colors.",
        icon: Eye,
        cards: individualVisual,
      },
    ],
  },
  {
    label: "Account",
    sections: [
      {
        slug: "profile",
        title: "Profile",
        description: "Your name, photo and how clubmates see you.",
        icon: User,
        island: "ProfileSettings",
      },
      {
        slug: "security",
        title: "Sign-in & security",
        description: "Email, password and two-factor.",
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
    description: "How votes work.",
    icon: Vote,
    scope: "club",
    cards: clubVoting,
  },
  {
    slug: "purchasing",
    title: "Club purchasing",
    description: "Trades and proposal limits.",
    icon: ShoppingCart,
    scope: "club",
    cards: clubPurchasing,
  },
  {
    slug: "general",
    title: "General",
    description: "Cash, members and privacy.",
    icon: Landmark,
    scope: "club",
    cards: clubGeneral,
  },
  {
    slug: "club-chat",
    title: "Club chat",
    description: "The club's chat.",
    icon: MessagesSquare,
    scope: "club",
    cards: clubChat,
  },
];

export const allSettingsSections = settingsGroups.flatMap((g) => g.sections);

export function getSettingsSection(slug: string) {
  return allSettingsSections.find((s) => s.slug === slug);
}
