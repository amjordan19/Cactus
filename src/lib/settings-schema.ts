/**
 * Every configurable setting, as data. The settings pages render straight
 * from this file, so adding or rewording a setting happens here.
 *
 * Your own choices are saved in the browser. Each club's rules are saved on
 * the server with the club, and the server enforces them (see
 * supabase/migrations/0005_money.sql and 0007_settings_work.sql).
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
        description: "Yes votes needed to pass.",
        choices: [
          c("majority", "Majority"),
          c("60", "60%"),
          c("75", "75%"),
          c("90", "90%"),
          c("unanimous", "Unanimous"),
        ],
        default: "75",
      },
      {
        id: "club.abstains",
        label: "Skipped votes",
        choices: [
          c("removed", "Not counted"),
          c("yes", "Counted as yes"),
          c("no", "Counted as no"),
        ],
        default: "removed",
        // Rules for us (not shown): a member can tap Skip, and anyone who hasn't voted when time runs out counts as skipped.
      },
      {
        id: "club.votingTime",
        label: "Time to vote",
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
        description: "Smallest share that can vote.",
        choices: [
          c("0", "No minimum"),
          c("n-over-4", "One quarter of an equal share"),
          c("n-over-3", "One third of an equal share"),
          c("n-over-2", "One half of an equal share"),
        ],
        default: "n-over-3",
      },
      {
        id: "club.endEarly",
        label: "End votes early",
        description: "Close once the result is clear.",
        choices: [c("on", "On"), c("off", "Off")],
        default: "on",
      },
      {
        id: "club.cancellation",
        label: "Canceling proposals",
        choices: [
          c("none", "Not allowed"),
          c("no-votes", "Before any votes are cast"),
          c("anytime", "Any time before the vote closes"),
        ],
        default: "none",
      },
      {
        id: "club.awayMode",
        label: "Away mode",
        description: "Votes skip members who are away.",
        choices: [c("on", "On"), c("off", "Off")],
        default: "on",
      },
      {
        id: "club.proposalLimit",
        label: "Proposals per member",
        choices: [
          c("none", "No limit"),
          c("1-day", "One per day"),
          c("2-day", "Two per day"),
          c("3-day", "Three per day"),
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
        description: "Who can find and join.",
        choices: [
          c("public-open", "Public: anyone can join"),
          c("public-request", "Public: request to join"),
          c("invite-only", "Private: invite only"),
        ],
        default: "public-request",
      },
      {
        id: "club.bigDecisions",
        label: "Big decisions",
        description: "Adding or removing members, and setting changes.",
        choices: [
          c("match-proposal", "Same as Votes to pass"),
          c("unanimous", "Unanimous"),
        ],
        default: "match-proposal",
        // Rules for us (not shown): a member being removed doesn't vote, and gets their stocks and cash like a withdrawal.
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
        description: "Always kept as cash.",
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
 * Rules every club follows. They aren't settings, so they're listed
 * read-only after a club's settings.
 */
export const CLUB_RULES: { title: string; text: string }[] = [
  { title: "Equal say", text: "One member, one vote. No admins." },
  { title: "Changing settings", text: "Only by member vote." },
  { title: "Joining", text: "New members buy in at today's value. Your % shrinks, but its dollar value doesn't." },
  { title: "Adding money", text: "Any amount, any time. It buys more of each stock in the club's mix, and your % grows." },
  { title: "Ownership", text: "Members own the stocks, not the club." },
  { title: "Withdrawals", text: "Any amount, once a day. Your part of each stock and the cash moves to you." },
  { title: "Leaving or removal", text: "Works like a full withdrawal. Removal needs 3+ members." },
  { title: "Skipping a vote", text: "No vote by the deadline counts as a skip." },
  { title: "Away", text: "Votes don't wait on members who are away." },
  { title: "Trades", text: "Passed proposals trade automatically at the next price." },
  { title: "Cash reserve", text: "Buys can't dip into the reserve." },
];

export const clubChat: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.chat.proposals",
        label: "Proposals in chat",
        description: "Vote right in the chat.",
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
      { id: "me.notify.prices", label: "Price moves", description: "5%+ moves in stocks you own or watch.", ...onOff(true) },
      { id: "me.notify.account", label: "Orders and money", description: "Fills, deposits and withdrawals.", ...onOff(true) },
      { id: "me.notify.votes", label: "Club votes", description: "New votes and results.", ...onOff(true) },
      { id: "me.notify.chat", label: "Chat messages", ...onOff(true) },
      { id: "me.notify.news", label: "News", description: "News on stocks you own or watch.", ...onOff(false) },
    ],
  },
];

export const individualDisplay: SettingsCard[] = [
  {
    settings: [
      {
        id: "me.mode",
        label: "Appearance",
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
        ...onOff(true),
      },
    ],
  },
];

export const STORAGE_KEY = "cactus.settings.v1";
