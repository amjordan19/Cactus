import {
  Bell,
  BriefcaseBusiness,
  Database,
  Lock,
  Palette,
  ShieldCheck,
  User,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";

/**
 * Settings registry. Each entry becomes a route at /settings/<slug> and a
 * link in the settings navigation, so adding a section is one entry here.
 * Until a section has real controls, its planned items render as
 * placeholders using the SettingsGroupCard / SettingsRow building blocks.
 */
export type SettingsSection = {
  slug: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** Settings expected in this section; shown as placeholders until built. */
  planned: { label: string; description: string }[];
};

export type SettingsGroup = {
  label: string;
  sections: SettingsSection[];
};

export const settingsGroups: SettingsGroup[] = [
  {
    label: "Account",
    sections: [
      {
        slug: "profile",
        title: "Profile",
        description: "Your name, photo and how clubmates see you.",
        icon: User,
        planned: [
          { label: "Display name", description: "Shown on votes and proposals." },
          { label: "Photo", description: "Appears next to your activity." },
          { label: "Bio", description: "A line about your investing style." },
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
          { label: "Two-factor authentication", description: "Add a second step at sign-in." },
          { label: "Active sessions", description: "Devices signed in to your account." },
        ],
      },
      {
        slug: "notifications",
        title: "Notifications",
        description: "What you hear about, and where.",
        icon: Bell,
        planned: [
          { label: "New proposals", description: "When a clubmate proposes a trade." },
          { label: "Voting reminders", description: "Before a vote closes." },
          { label: "Results", description: "When a proposal passes or fails." },
          { label: "Channels", description: "Email, push and in-app." },
        ],
      },
      {
        slug: "appearance",
        title: "Appearance",
        description: "Theme, density and number formatting.",
        icon: Palette,
        planned: [
          { label: "Theme", description: "Dark, light or match your device." },
          { label: "Gain and loss colors", description: "Green/red or an accessible alternative." },
          { label: "Number format", description: "Currency and decimal display." },
        ],
      },
    ],
  },
  {
    label: "Clubs",
    sections: [
      {
        slug: "clubs",
        title: "Club membership",
        description: "Clubs you belong to, invites and leaving a club.",
        icon: Users,
        planned: [
          { label: "Your clubs", description: "Roles and membership in each club." },
          { label: "Pending invites", description: "Invitations waiting on you." },
          { label: "Default club", description: "The club you open to." },
        ],
      },
      {
        slug: "voting",
        title: "Voting",
        description: "How you vote and get asked to vote.",
        icon: Vote,
        planned: [
          { label: "Vote confirmation", description: "Confirm before a vote is cast." },
          { label: "Delegation", description: "Let a clubmate vote for you while away." },
        ],
      },
    ],
  },
  {
    label: "Trading",
    sections: [
      {
        slug: "trading",
        title: "Trading defaults",
        description: "Defaults used when you draft a proposal.",
        icon: BriefcaseBusiness,
        planned: [
          { label: "Default order type", description: "Market or limit." },
          { label: "Position sizing", description: "Shares or dollar amount." },
          { label: "Paper account", description: "Starting balance and reset." },
        ],
      },
    ],
  },
  {
    label: "Privacy & data",
    sections: [
      {
        slug: "privacy",
        title: "Privacy",
        description: "Who can find you and see your activity.",
        icon: Lock,
        planned: [
          { label: "Profile visibility", description: "Clubmates only, or anyone with a link." },
          { label: "Activity sharing", description: "Show your votes to clubmates." },
        ],
      },
      {
        slug: "data",
        title: "Data & export",
        description: "Download your data or delete your account.",
        icon: Database,
        planned: [
          { label: "Export", description: "Trades, votes and activity as CSV." },
          { label: "Delete account", description: "Remove your account and data." },
        ],
      },
    ],
  },
];

export const allSettingsSections = settingsGroups.flatMap((g) => g.sections);

export function getSettingsSection(slug: string) {
  return allSettingsSections.find((s) => s.slug === slug);
}
