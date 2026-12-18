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
        description: "Share of votes that must be yes for a proposal to pass.",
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
        description: "How skipped votes are counted.",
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
        description: "How long members have to vote on a proposal.",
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
        description: "The minimum stake a member needs to vote.",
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
        description: "Close a vote as soon as the outcome is certain.",
        choices: [c("on", "On"), c("off", "Off")],
        default: "on",
      },
      {
        id: "club.cancellation",
        label: "Canceling proposals",
        description: "When members can withdraw their own proposals.",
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
        description: "Votes don't wait on members during their away hours.",
        choices: [c("on", "On"), c("off", "Off")],
        default: "on",
      },
      {
        id: "club.proposalLimit",
        label: "Proposals per member",
        description: "How many proposals each member can make.",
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
        description: "Who can find the club and how new members join.",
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
        description: "Votes to add members, remove members or change settings.",
        choices: [
          c("match-proposal", "Same as Votes to pass"),
          c("unanimous", "Unanimous"),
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
        description: "Share of the club's value always kept in cash.",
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
  { title: "Equal say", text: "Every member has one vote. There are no admins." },
  { title: "Changing settings", text: "Settings can only be changed by a vote of the members." },
  { title: "Joining", text: "New members buy in at the club's current value. Everyone's stake gets smaller in proportion, but what it's worth stays the same." },
  { title: "Withdrawals", text: "A member who takes money out receives their stake's share of every stock, sold at the next trade, plus the same share of club cash." },
  { title: "Leaving or removal", text: "Leaving works like a full withdrawal. Removing a member takes a club of at least 3 members. A member who is removed is paid out the same way and doesn't vote on their own removal." },
  { title: "Skipping a vote", text: "Members can choose to skip. Anyone who hasn't voted when time runs out is counted as skipped." },
  { title: "Away hours", text: "Members set away hours under Settings › Away hours, at least 12 hours in advance. While a member is away, votes don't wait on them, unless they vote anyway." },
  { title: "Trades", text: "Once a proposal passes, the order is placed automatically and fills at the next trade, including after hours." },
  { title: "Cash reserve", text: "Purchases can't take club cash below the cash reserve." },
];

export const clubChat: SettingsCard[] = [
  {
    settings: [
      {
        id: "club.chat.proposals",
        label: "Proposals in chat",
        description: "Show proposals in the club chat so members can vote there.",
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
      { id: "me.notify.prices", label: "Price moves", description: "A stock you own or watch moves 5% in a day. Coming with live prices.", ...onOff(true) },
      { id: "me.notify.account", label: "Orders and money", description: "Orders filled, and money in or out.", ...onOff(true) },
      { id: "me.notify.votes", label: "Club votes", description: "Proposals that need your vote, and results.", ...onOff(true) },
      { id: "me.notify.chat", label: "Chat messages", description: "New messages in your chats.", ...onOff(true) },
      { id: "me.notify.news", label: "News", description: "News about stocks you own or watch. Coming with live prices.", ...onOff(false) },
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
        description: "Hides swear words in chats, posts and comments.",
        ...onOff(true),
      },
    ],
  },
];

export const STORAGE_KEY = "cactus.settings.v1";
