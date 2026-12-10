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
        description: "Margin, options and alerts for your own account.",
        icon: BriefcaseBusiness,
        cards: individualTrading,
      },
      {
        slug: "chat",
        title: "Chat",
        description: "Your chat notifications and filter.",
        icon: MessageCircle,
        cards: individualChat,
      },
      {
        slug: "visual",
        title: "Visual",
        description: "Light or dark mode, and a colorblind filter.",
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
        planned: [
          {
            label: "Display name",
            description: "Shown on votes and proposals.",
          },
          { label: "Photo", description: "Appears next to your activity." },
        ],
      },
      {
        slug: "security",
        title: "Sign-in & security",
        description: "Email, password, two-factor and active sessions.",
        icon: ShieldCheck,
        planned: [
          { label: "Email", description: "Used to sign in and for notices." },
          { label: "Password", description: "Change your password." },
          {
            label: "Two-factor authentication",
            description: "Add a second step at sign-in.",
          },
        ],
      },
    ],
  },
];

/** Club rules. Each club has its own copy, at /clubs/<club>/settings. */
export const clubSettingsSections: SettingsSection[] = [
  {
    slug: "voting",
    title: "Voting",
    description: "How proposals are voted on and when votes end.",
    icon: Vote,
    scope: "club",
    cards: clubVoting,
  },
  {
    slug: "purchasing",
    title: "Club purchasing",
    description: "How passed proposals become trades, and proposal limits.",
    icon: ShoppingCart,
    scope: "club",
    cards: clubPurchasing,
  },
  {
    slug: "general",
    title: "General",
    description: "Cash, membership, visibility and withdrawals.",
    icon: Landmark,
    scope: "club",
    cards: clubGeneral,
  },
  {
    slug: "club-chat",
    title: "Club chat",
    description: "Rules for the club's chat.",
    icon: MessagesSquare,
    scope: "club",
    cards: clubChat,
  },
];

export const allSettingsSections = settingsGroups.flatMap((g) => g.sections);

export function getSettingsSection(slug: string) {
  return allSettingsSections.find((s) => s.slug === slug);
}
