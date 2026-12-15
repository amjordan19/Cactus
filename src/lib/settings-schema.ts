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

/* ---------------------------------------------------------------- Club */

/**
 * Club rules, simplified (Andrew, Dec 15). Words used everywhere: member,
 * proposal, vote, skip (not "abstain"), stake, equal share (100% / members),
 * club cash, cash reserve. Every member is equal: there are no admins.
 * Options trading is left out until options exist.
 */
export const clubVoting: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.approval",
        label: "Votes to pass",
        description: "Share of votes that must be yes.",
        choices: [
          c("majority", "Majority"),
          c("60", "60%"),
          c("75", "75%"),
          c("90", "90%"),
          c("unanimous", "Everyone"),
        ],
        default: "75",
      },
      {
        id: "club.abstains",
        label: "Skipped votes",
        description: "How a skipped vote is counted.",
        choices: [
          c("removed", "Left out"),
          c("yes", "Count as yes"),
          c("no", "Count as no"),
        ],
        default: "removed",
        // Rules for us (not shown): a member can tap Skip, and anyone who hasn't voted when time runs out counts as skipped.
      },
      {
        id: "club.votingTime",
        label: "Time to vote",
        description: "How long members have to vote.",
        choices: [
          c("15m", "15 minutes"),
          c("30m", "30 minutes"),
          c("1h", "1 hour"),
          c("custom", "Custom"),
        ],
        default: "30m",
        customDuration: { choice: "custom", maxHours: 24 },
        // Rules for us (not shown): real time, nights and weekends too. A trade that passes after hours fills at the next trade.
      },
      {
        id: "club.stakeToVote",
        label: "Stake to vote",
        description: "The smallest stake a member needs to vote.",
        choices: [
          c("0", "None"),
          c("n-over-4", "A quarter of an equal share"),
          c("n-over-3", "A third of an equal share"),
          c("n-over-2", "Half an equal share"),
        ],
        default: "n-over-3",
      },
      {
        id: "club.endEarly",
        label: "End votes early",
        description: "Close a vote as soon as the result can't change.",
        choices: [c("on", "On"), c("off", "Off")],
        default: "on",
      },
      {
        id: "club.cancellation",
        label: "Canceling a proposal",
        description: "When the proposer can take it back.",
        choices: [
          c("none", "Never"),
          c("no-votes", "Before anyone votes"),
          c("anytime", "Anytime before it closes"),
        ],
        default: "none",
      },
      {
        id: "club.awayMode",
        label: "Away mode",
        description: "Members set away hours 12 hours ahead. Votes then count as skipped.",
        choices: [c("on", "On"), c("off", "Off")],
        default: "on",
      },
      {
        id: "club.proposalLimit",
        label: "Proposal limit",
        description: "How many proposals each member can make.",
        choices: [
          c("none", "No limit"),
          c("1-day", "1 a day per member"),
          c("3-day", "3 a day per member"),
        ],
        default: "none",
      },
    ],
  },
];

export const clubMembers: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.visibility",
        label: "Privacy",
        description: "Who can find the club and how people join.",
        choices: [
          c("public-open", "Public, anyone can join"),
          c("public-request", "Public, ask to join"),
          c("invite-only", "Private, invite only"),
        ],
        default: "public-request",
      },
      {
        id: "club.bigDecisions",
        label: "Big decisions",
        description: "Votes to add members, remove members or change settings.",
        choices: [
          c("match-proposal", "Same as Votes to pass"),
          c("unanimous", "Everyone must agree"),
        ],
        default: "match-proposal",
        // Rules for us (not shown): a member being removed doesn't vote, and is paid out like a withdrawal.
      },
    ],
  },
];

export const clubCash: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.cashMaintenance",
        label: "Cash reserve",
        description: "Part of the club's value always kept as club cash.",
        choices: [
          c("0", "None"),
          c("5", "5%"),
          c("10", "10%"),
          c("15", "15%"),
          c("25", "25%"),
        ],
        default: "15",
        // Rules for us (not shown): buys can't take club cash below the reserve. Nothing is sold to refill it.
      },
    ],
  },
];

/**
 * How withdrawals work (Andrew, Dec 15). Not a setting: a member who takes
 * money out gets their stake's % of every stock (sold at the next trade) and
 * the same % of club cash. Everyone else keeps the same mix and stake.
 */
export const WITHDRAWAL_RULE =
  "Withdrawals: a member who takes money out gets their stake's share of every stock (sold at the next trade) and the same share of club cash. Everyone else keeps the same mix and stake.";

export const clubChat: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.chat.proposals",
        label: "Proposals in chat",
        description: "Members can see and vote on proposals in the chat.",
        choices: [c("on", "On"), c("off", "Off")],
        default: "on",
      },
    ],
  },
];

/* ---------------------------------------------------------- Individual */

const onOff = (defaultOn: boolean) => ({
  choices: [c("on", "On"), c("off", "Off")],
  default: defaultOn ? "on" : "off",
});

/** Margin and options are left out until they exist. */
export const individualNotifications: SettingsCard[] = [
  {
    settings: [
      { id: "me.notify.prices", label: "Price moves", description: "A stock you own or watch moves 5% in a day.", ...onOff(true) },
      { id: "me.notify.account", label: "Orders and money", description: "Orders filled, and money in or out.", ...onOff(true) },
      { id: "me.notify.votes", label: "Club votes", description: "Proposals that need your vote, and results.", ...onOff(true) },
      { id: "me.notify.chat", label: "Chat messages", description: "New messages in your chats.", ...onOff(true) },
      { id: "me.notify.news", label: "News", description: "News about stocks you own or watch.", ...onOff(false) },
    ],
  },
];

export const individualDisplay: SettingsCard[] = [
  {
    settings: [
      {
        id: "me.mode",
        label: "Appearance",
        description: "Light, dark or desert look.",
        choices: [c("light", "Light"), c("dark", "Dark"), c("desert", "Desert")],
        default: "light",
      },
      {
        id: "me.colorblind",
        label: "Colorblind colors",
        description: "Shows gains in blue and losses in orange.",
        ...onOff(false),
      },
      {
        id: "me.chat.profanity",
        label: "Hide profanity",
        description: "Hides swear words in every chat you see.",
        ...onOff(true),
      },
    ],
  },
];

export const STORAGE_KEY = "cactus.settings.v1";
