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
  c("n-over-3", "Based on club size"),
  c("0", "None"),
  c("5", "5%"),
  c("10", "10%"),
  c("15", "15%"),
  c("20", "20%"),
  c("25", "25%"),
  c("30", "30%"),
  c("33", "33%"),
  c("n-over-2", "Based on club size, higher"),
  c("n-over-4", "Based on club size, lower"),
];

const memberVoteChoices = () => [
  c("match-proposal", "Club vote, same as proposals"),
  c("unanimous", "Club vote, everyone agrees"),
  c("any", "Club vote, any amount of yes"),
  c("admins", "Admins decide"),
];

const profanity: Setting = {
  id: "profanity",
  label: "Profanity filter",
  choices: [c("on", "On"), c("off", "Off")],
  default: "on",
};

/* ---------------------------------------------------------------- Club */

export const clubVoting: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.approval",
        label: "Votes needed to pass",
        description: "Share of votes that must be yes.",
        choices: [
          c("75", "75%"),
          c("majority", "Majority"),
          c("unanimous", "Everyone"),
          ...["55", "60", "65", "70", "80", "85", "90", "95"].map((p) => c(p, `${p}%`)),
        ],
        default: "75",
      },
      {
        id: "club.abstains",
        label: "If someone doesn't vote",
        choices: [
          c("removed", "Not counted"),
          c("yes", "Counts as yes"),
          c("no", "Counts as no"),
          c("hybrid", "Each member chooses"),
        ],
        default: "removed",
      },
      {
        id: "club.votingTime",
        label: "Voting time",
        description: "How long a vote stays open.",
        choices: [
          c("30m", "30 minutes"),
          c("5m", "5 minutes"),
          c("10m", "10 minutes"),
          c("15m", "15 minutes"),
          c("20m", "20 minutes"),
          c("25m", "25 minutes"),
          c("45m", "45 minutes"),
          c("1h", "1 hour"),
          c("custom", "Custom"),
        ],
        default: "30m",
        customDuration: { choice: "custom", maxHours: 24 },
      },
      {
        id: "club.stakeToVote",
        label: "Ownership needed to vote",
        description: "How much of the club a member must own.",
        choices: stakeChoices,
        default: "n-over-3",
      },
      {
        id: "club.votingPeriod",
        label: "When a vote ends",
        choices: [
          c("early", "As soon as the result is clear"),
          c("everyone", "When everyone has voted"),
          c("timed", "When time runs out"),
        ],
        default: "early",
      },
      {
        id: "club.cancellation",
        label: "Canceling a proposal",
        choices: [
          c("none", "Not allowed"),
          c("anytime", "Proposer can cancel anytime"),
          c("no-votes", "Proposer can cancel before any votes"),
          c("after-suggestion", "Proposer can cancel after a suggestion"),
        ],
        default: "none",
      },
      {
        id: "club.suggestions",
        label: "Suggestions",
        choices: [
          c("1-per-proposal", "1 per proposal"),
          c("off", "Off"),
          c("1-per-week", "1 a week"),
          c("1-per-day", "1 a day"),
        ],
        default: "1-per-proposal",
      },
      {
        id: "club.autoAbstain",
        label: "Away mode",
        description: "Members can set times they're away and skip votes.",
        choices: [
          c("anytime", "On"),
          c("off", "Off"),
          c("12h", "On, set 12 hours ahead"),
          c("1d", "On, set 1 day ahead"),
        ],
        default: "anytime",
      },
      {
        id: "club.abstainPenalty",
        label: "Missing too many votes",
        choices: [
          c("none", "Nothing happens"),
          c("no-vote-1w", "Can't vote for 1 week"),
          c("no-propose-1w", "Can't propose for 1 week"),
          c("expulsion-proposal", "Club votes on removing them"),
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
        label: "Placing the trade",
        description: "After a proposal passes.",
        choices: [
          c("automatic", "Automatically"),
          c("creator", "Proposer places it"),
          c("admin", "Admin places it"),
        ],
        default: "automatic",
      },
      {
        id: "club.priceFluctuation",
        label: "Price wiggle room",
        description: "How far the price can move from the proposal.",
        choices: [
          c("proposal-limits", "Set in each proposal"),
          c("1", "Within 1%"),
          c("2", "Within 2%"),
          c("3", "Within 3%"),
          c("none", "Exact price only"),
        ],
        default: "proposal-limits",
      },
      {
        id: "club.proposalLimitUser",
        label: "Proposals per member",
        choices: [
          c("none", "No limit"),
          c("1-day", "1 a day"),
          c("3-day", "3 a day"),
          c("user", "Each member picks"),
        ],
        default: "none",
      },
      {
        id: "club.proposalLimitClub",
        label: "Proposals per club",
        choices: [
          c("none", "No limit"),
          c("10-day", "10 a day"),
          c("50-week", "50 a week"),
          c("n", "1 per member"),
          c("2n", "2 per member"),
          c("5n", "5 per member"),
        ],
        default: "none",
      },
      {
        id: "club.options",
        label: "Options trading",
        choices: [
          c("off", "Off"),
          c("level1", "Calls and puts", true),
          c("level2", "Spreads", true),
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
        label: "Cash to keep",
        description: "Share of the club kept as cash.",
        choices: [
          c("15", "15%"),
          c("0", "None"),
          c("5", "5%"),
          c("10", "10%"),
          c("20", "20%"),
          c("25", "25%"),
        ],
        default: "15",
      },
      {
        id: "club.visibility",
        label: "Who can see and join",
        choices: [
          c("public-request", "Public, ask to join"),
          c("private", "Private"),
          c("private-visible", "Private, but results are public"),
          c("public-open", "Public, anyone can join"),
          c("invite-only", "Invite only"),
        ],
        default: "public-request",
      },
      {
        id: "club.invites",
        label: "Adding members",
        choices: [...memberVoteChoices(), c("anyone", "Anyone can add")],
        default: "match-proposal",
      },
      {
        id: "club.settingsChanges",
        label: "Settings changes",
        choices: memberVoteChoices(),
        default: "match-proposal",
      },
      {
        id: "club.expulsion",
        label: "Removing members",
        choices: memberVoteChoices(),
        default: "match-proposal",
      },
    ],
  },
  {
    title: "Withdrawals",
    description: "Taking money out of the club.",
    settings: [
      {
        id: "club.withdrawal",
        label: "How withdrawals work",
        choices: [
          c("anytime", "Anytime"),
          c("from-cash", "Paid from the club's cash"),
          c("sell-positions", "Sell stocks if cash runs short"),
        ],
        default: "anytime",
      },
      {
        id: "club.withdrawalAllotted",
        label: "Time to sell",
        nested: true,
        showIf: { id: "club.withdrawal", in: ["sell-positions"] },
        choices: [
          c("2d", "2 trading days"),
          c("instant", "Right away"),
          c("1d", "1 trading day"),
          c("3d", "3 trading days"),
          c("5d", "5 trading days"),
        ],
        default: "2d",
        // Rules for us (not shown): Proposals can't use cash maintenance or margin while a withdrawal is pending. If the allotted time passes, stock positions shrink by an equal percent to cover the withdrawal. If there are no stocks, only options, the option closest in value to the withdrawal (and greater) is closed.
      },
      {
        id: "club.withdrawalHours",
        label: "When you can withdraw",
        choices: [
          c("always", "Anytime"),
          c("extended", "Outside market hours"),
          c("after-hours", "After hours only"),
        ],
        default: "always",
        // Rules for us (not shown): The club can also vote to lower cash maintenance after a withdrawal instead of closing positions.
      },
      {
        id: "club.restorationPeriod",
        label: "Time to refill cash",
        description: "After a withdrawal.",
        showIf: { id: "club.cashMaintenance", notIn: ["0"] },
        choices: [c("2w", "2 weeks"), c("1w", "1 week"), c("3w", "3 weeks")],
        default: "2w",
        // Rules for us (not shown): If it isn't restored in time, positions are sold or closed the same way as an overdue withdrawal. Withdrawal and restoration settings can't change while a withdrawal is pending; changes apply to the next one.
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
        label: "Show proposals in chat",
        choices: [c("yes", "Yes"), c("no", "No")],
        default: "yes",
      },
      {
        id: "club.chat.invites",
        label: "Who can invite to chat",
        choices: [
          c("anyone", "Anyone in the chat"),
          c("admin", "Admin only"),
          c("off", "No one"),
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
          c("level1", "Calls and puts"),
          c("level2", "Spreads", true),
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
      { id: "me.newsNotifications", label: "News alerts", ...onOff(false) },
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
          c("all", "All"),
          c("proposals", "Votes only"),
          c("none", "Off"),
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
        label: "Colorblind colors",
        description: "Gains in blue, losses in orange.",
        choices: [c("off", "Off"), c("on", "On")],
        default: "off",
      },
    ],
  },
];

export const STORAGE_KEY = "cactus.settings.v1";
