/**
 * Every configurable setting, as data. The settings pages render straight
 * from this file, so adding or rewording a setting happens here.
 *
 * Choices are saved in the browser for now. Club rules (voting, purchasing,
 * withdrawals, ...) are stored but not enforced until those features exist.
 */

export type Choice = {
  /** Stable id saved in storage. Never rename one that has shipped. */
  value: string;
  label: string;
  /** Needs an application before it can be turned on. */
  application?: boolean;
};

export type ShowIf = { id: string; in?: string[]; notIn?: string[] };

export type Setting = {
  id: string;
  label: string;
  description?: string;
  choices: Choice[];
  /** value of the default choice */
  default: string;
  /** Extra rules shown under the control. */
  notes?: string[];
  /** Only shown when another setting has one of these values. */
  showIf?: ShowIf;
  /** A choice that opens a "type a duration" input, capped in hours. */
  customDuration?: { choice: string; maxHours: number };
  /** Rendered indented under the setting before it. */
  nested?: boolean;
};

export type SettingsCard = { title?: string; description?: string; settings: Setting[] };

const c = (value: string, label: string, application?: boolean): Choice => ({
  value,
  label,
  application,
});

/** n is the number of members in the club. */
const stakeChoices = [
  c("n-over-3", "Depends on number of members (n/3%)"),
  c("0", "No stake required (0%)"),
  c("5", "5%"),
  c("10", "10%"),
  c("15", "15%"),
  c("20", "20%"),
  c("25", "25%"),
  c("30", "30%"),
  c("33", "33%"),
  c("n-over-2", "Member based (n/2%)"),
  c("n-over-4", "Member based (n/4%)"),
];

const memberVoteChoices = (thing: string, verb: string) => [
  c("match-proposal", `Members vote to ${verb}, same percentage as proposals`),
  c("unanimous", `Members vote to ${verb}, unanimous`),
  c("any", `Members vote to ${verb}, any percentage`),
  c("admins", `Admins ${thing}`),
];

const profanity: Setting = {
  id: "profanity",
  label: "Profanity filter",
  choices: [c("on", "No profanity"), c("off", "Filter off")],
  default: "on",
};

/* ---------------------------------------------------------------- Club */

export const clubVoting: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.approval",
        label: "Yes votes required for approval",
        description: "Share of counted votes that must be yes for a proposal to pass.",
        choices: [
          c("75", "75%"),
          c("majority", "Lowest (majority)"),
          c("unanimous", "Highest (unanimous)"),
          ...["55", "60", "65", "70", "80", "85", "90", "95"].map((p) => c(p, `${p}%`)),
        ],
        default: "75",
      },
      {
        id: "club.abstains",
        label: "Abstains",
        choices: [
          c("removed", "Abstains removed from the vote"),
          c("yes", "Abstains count as yes"),
          c("no", "Abstains count as no"),
          c("hybrid", "Hybrid: each member picks yes or no for their abstains"),
        ],
        default: "removed",
      },
      {
        id: "club.votingTime",
        label: "Voting time",
        description: "How long a proposal stays open.",
        choices: [
          c("30m", "30 minutes"),
          c("5m", "5 minutes"),
          c("10m", "10 minutes"),
          c("15m", "15 minutes"),
          c("20m", "20 minutes"),
          c("25m", "25 minutes"),
          c("45m", "45 minutes"),
          c("1h", "1 hour"),
          c("custom", "Custom (up to 24 hours)"),
        ],
        default: "30m",
        customDuration: { choice: "custom", maxHours: 24 },
      },
      {
        id: "club.stakeToVote",
        label: "Required stake to vote",
        description: "Share of the club a member must own to vote.",
        choices: stakeChoices,
        default: "n-over-3",
      },
      {
        id: "club.votingPeriod",
        label: "Voting period",
        choices: [
          c("early", "Ends as soon as enough yes or no votes are in"),
          c("everyone", "Ends once everyone has voted"),
          c("timed", "Time based, ends when time runs out"),
        ],
        default: "early",
      },
      {
        id: "club.cancellation",
        label: "Proposal cancellation",
        choices: [
          c("none", "No cancellation"),
          c("anytime", "Creator can cancel anytime"),
          c("no-votes", "Creator can cancel if no one has voted"),
          c("after-suggestion", "Creator can cancel if a suggestion has been made"),
        ],
        default: "none",
      },
      {
        id: "club.suggestions",
        label: "Suggestions",
        choices: [
          c("1-per-proposal", "Allowed, 1 per proposal"),
          c("off", "Not allowed"),
          c("1-per-week", "Allowed, 1 per week"),
          c("1-per-day", "Allowed, 1 per day"),
        ],
        default: "1-per-proposal",
      },
      {
        id: "club.autoAbstain",
        label: "Auto-abstain",
        description: "Members set hours when they're away and abstain automatically.",
        choices: [
          c("anytime", "Allowed, members set hours anytime"),
          c("off", "Not allowed"),
          c("12h", "Allowed, hours set 12 hours in advance"),
          c("1d", "Allowed, hours set 1 day in advance"),
        ],
        default: "anytime",
      },
      {
        id: "club.abstainPenalty",
        label: "Abstain penalties",
        description: "What happens after excessive abstains.",
        choices: [
          c("none", "No penalty"),
          c("no-vote-1w", "Voting privileges removed for 1 week"),
          c("no-propose-1w", "Proposal privileges removed for 1 week"),
          c("expulsion-proposal", "Automatic proposal to expel the member"),
        ],
        default: "none",
      },
    ],
  },
];

export const clubPurchasing: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.submission",
        label: "Submission",
        description: "Who places the trade once a proposal passes.",
        choices: [
          c("automatic", "Binding, submitted automatically"),
          c("creator", "Proposal creator submits the trade"),
          c("admin", "Group admin submits the trade"),
        ],
        default: "automatic",
      },
      {
        id: "club.priceFluctuation",
        label: "Price fluctuation",
        description: "How far the fill price may move from the proposal.",
        choices: [
          c("proposal-limits", "Upper and lower limits set in each proposal"),
          c("1", "Within 1% of the proposal price"),
          c("2", "Within 2% of the proposal price"),
          c("3", "Within 3% of the proposal price"),
          c("none", "No price fluctuation"),
        ],
        default: "proposal-limits",
      },
      {
        id: "club.proposalLimitUser",
        label: "Proposals per member",
        choices: [
          c("none", "No limit"),
          c("1-day", "1 per day"),
          c("3-day", "3 per day"),
          c("user", "Each member sets their own"),
        ],
        default: "none",
      },
      {
        id: "club.proposalLimitClub",
        label: "Proposals for the whole club",
        choices: [
          c("none", "No limit"),
          c("10-day", "10 per day"),
          c("50-week", "50 per week"),
          c("n", "1 per member (n)"),
          c("2n", "2 per member (2n)"),
          c("5n", "5 per member (5n)"),
        ],
        default: "none",
      },
      {
        id: "club.options",
        label: "Options",
        choices: [
          c("off", "Off"),
          c("level1", "Calls or puts (level 1)", true),
          c("level2", "Option spreads (level 2)", true),
        ],
        default: "off",
      },
    ],
  },
];

export const clubGeneral: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.cashMaintenance",
        label: "Cash maintenance",
        description: "Share of the club kept in cash.",
        choices: [
          c("15", "15%"),
          c("0", "No cash required (0%)"),
          c("5", "5%"),
          c("10", "10%"),
          c("20", "20%"),
          c("25", "25%"),
        ],
        default: "15",
      },
      {
        id: "club.visibility",
        label: "Visibility",
        choices: [
          c("public-request", "Public, request to join"),
          c("private", "Fully private"),
          c("private-visible", "Private, but portfolio visible and on leaderboards"),
          c("public-open", "Public, anyone can join"),
          c("invite-only", "Private, invite only"),
        ],
        default: "public-request",
      },
      {
        id: "club.invites",
        label: "Adding members",
        choices: [...memberVoteChoices("add members", "add members"), c("anyone", "Anyone can add new members")],
        default: "match-proposal",
      },
      {
        id: "club.settingsChanges",
        label: "Settings changes",
        choices: memberVoteChoices("change settings", "change settings"),
        default: "match-proposal",
      },
      {
        id: "club.expulsion",
        label: "Expulsion",
        choices: memberVoteChoices("can expel members", "expel members"),
        default: "match-proposal",
      },
    ],
  },
  {
    title: "Withdrawals",
    description: "How members take money out of the club.",
    settings: [
      {
        id: "club.withdrawal",
        label: "Withdrawal capability",
        choices: [
          c("anytime", "Withdrawals can be made at any point"),
          c("from-cash", "Money comes from cash maintenance"),
          c("sell-positions", "Club sells positions within an allotted time if cash maintenance isn't enough"),
        ],
        default: "anytime",
      },
      {
        id: "club.withdrawalAllotted",
        label: "Allotted time to sell",
        nested: true,
        showIf: { id: "club.withdrawal", in: ["sell-positions"] },
        choices: [
          c("2d", "2 trading days"),
          c("instant", "Instant (not available after hours or premarket)"),
          c("1d", "1 trading day"),
          c("3d", "3 trading days"),
          c("5d", "5 trading days"),
        ],
        default: "2d",
        notes: [
          "Proposals can't use cash maintenance or margin while a withdrawal is pending.",
          "If the allotted time passes, stock positions shrink by an equal percent to cover the withdrawal.",
          "If there are no stocks, only options, the option closest in value to the withdrawal (and greater) is closed.",
        ],
      },
      {
        id: "club.withdrawalHours",
        label: "When withdrawals can happen",
        description: "Decided by club vote.",
        choices: [
          c("always", "All the time"),
          c("extended", "Premarket and after hours only"),
          c("after-hours", "After hours only"),
        ],
        default: "always",
        notes: [
          "The club can also vote to lower cash maintenance after a withdrawal instead of closing positions.",
        ],
      },
      {
        id: "club.restorationPeriod",
        label: "Cash maintenance restoration period",
        description: "Time the club has to restore cash maintenance after a withdrawal.",
        showIf: { id: "club.cashMaintenance", notIn: ["0"] },
        choices: [c("2w", "2 weeks"), c("1w", "1 week"), c("3w", "3 weeks")],
        default: "2w",
        notes: [
          "If it isn't restored in time, positions are sold or closed the same way as an overdue withdrawal.",
          "Withdrawal and restoration settings can't change while a withdrawal is pending; changes apply to the next one.",
        ],
      },
    ],
  },
];

export const clubChat: SettingsCard[] = [
  {
    settings: [
      { ...profanity, id: "club.chat.profanity" },
      {
        id: "club.chat.proposals",
        label: "Proposals in chat",
        choices: [c("yes", "Yes"), c("no", "No")],
        default: "yes",
      },
      {
        id: "club.chat.invites",
        label: "Chat invites",
        choices: [
          c("anyone", "Anyone in chat can invite"),
          c("admin", "Only the group admin can invite"),
          c("off", "Invites off"),
        ],
        default: "anyone",
      },
    ],
  },
];

/* ---------------------------------------------------------- Individual */

const onOff = (defaultOn: boolean) => ({
  choices: [c("on", "On"), c("off", "Off")],
  default: defaultOn ? "on" : "off",
});

export const individualTrading: SettingsCard[] = [
  {
    settings: [
      {
        id: "me.margin",
        label: "Margin",
        choices: [c("off", "Off"), c("on", "On", true)],
        default: "off",
      },
      {
        id: "me.options",
        label: "Options",
        choices: [
          c("off", "Off"),
          c("level1", "Level 1, standard"),
          c("level2", "Level 2, spreads", true),
        ],
        default: "off",
      },
    ],
  },
  {
    title: "Alerts",
    settings: [
      { id: "me.stockAlerts", label: "Stock alerts", ...onOff(true) },
      { id: "me.accountAlerts", label: "Account alerts", ...onOff(true) },
      { id: "me.newsNotifications", label: "News notifications", ...onOff(false) },
    ],
  },
];

export const individualChat: SettingsCard[] = [
  {
    settings: [
      {
        id: "me.chat.notifications",
        label: "Notifications",
        choices: [
          c("all", "All notifications"),
          c("proposals", "Proposals and suggestions only"),
          c("none", "No notifications"),
        ],
        default: "all",
      },
      { ...profanity, id: "me.chat.profanity" },
    ],
  },
];

export const individualVisual: SettingsCard[] = [
  {
    settings: [
      {
        id: "me.mode",
        label: "Mode",
        choices: [c("light", "Light"), c("dark", "Dark")],
        default: "light",
      },
      {
        id: "me.colorblind",
        label: "Colorblind",
        description: "Shows gains in blue and losses in orange.",
        choices: [c("off", "No filter"), c("on", "Colorblind filter")],
        default: "off",
      },
    ],
  },
];

export const STORAGE_KEY = "cactus.settings.v1";
