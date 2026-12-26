/**
 * The Terms of Service and Privacy Policy, shown at /terms and /privacy.
 * They describe what the app really does: when a feature changes what's
 * collected, shown or kept, change the words here too. Change LEGAL_VERSION
 * (and the date) whenever the meaning changes; sign-up records it.
 */
export const LEGAL_VERSION = "2026-12-26.3";
export const LEGAL_DATE = "December 26, 2026";
/** The people who run Cactus, and the parties to the Terms. */
export const FOUNDERS = "Andrew Jordan and Akhil Srirama";
export const CONTACT_EMAIL = "founders@investcactus.com";
const SITE = "cactus-seven-delta.vercel.app";

/** A paragraph, a bullet list (with an optional bold start), or a table. In text, [words](link) is a link. */
export type LegalBlock = string | { list: (string | [string, string])[] } | { head: string[]; rows: string[][] };
export type LegalSection = { title: string; blocks: LegalBlock[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };

const mail = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`;

export const terms: LegalDoc = {
  title: "Terms of Service",
  intro: `These Terms are an agreement between you and ${FOUNDERS} (together, “Cactus”, “we”, “us”). They cover your use of the Cactus app and website at ${SITE} (the “Service”). By creating an account or using the Service, you agree to these Terms and to our [Privacy Policy](/privacy). If you don’t agree, don’t use Cactus.`,
  sections: [
    {
      title: "Who can use Cactus",
      blocks: [
        {
          list: [
            "You must be at least 18 years old and live in the United States.",
            "You may have only one account. Keep your password safe; you are responsible for what happens on your account.",
            "Give us a real email address and keep it up to date.",
            "You can’t use Cactus if we have banned you before, or if the law doesn’t allow you to.",
          ],
        },
      ],
    },
    {
      title: "Paper money only",
      blocks: [
        "Everything in Cactus is pretend. The dollars, buying power, trades, club money, gains and losses are simulated (“paper money”). They are not real money, have no cash value, and can’t be withdrawn, sold, transferred or traded for anything of value. No real securities are bought or sold. Cactus is not a broker, a bank, an exchange or an investment adviser, and it does not hold any of your money.",
        "Paper-money codes can be redeemed once per account. We may reset, adjust or remove paper balances, trades or clubs at any time, for example to fix a bug, stop abuse or start a new test period.",
      ],
    },
    {
      title: "Not investment advice",
      blocks: [
        "Nothing on Cactus is investment, financial, tax or legal advice, or a recommendation to buy or sell anything. This includes prices, charts, posts, comments, messages, club votes and anything other users say. Results in paper trading don’t predict real results. Talk to a licensed professional before you invest real money, and make your own decisions.",
      ],
    },
    {
      title: "Market data",
      blocks: [
        "Prices, charts, company details and logos come from third-party providers (currently Finnhub). They may be delayed, incomplete, approximate or wrong, and may not reflect the price you could get in a real market. Paper trades fill at the latest price we have when they go through, which may differ from the price you saw. We don’t guarantee any data, and you can’t rely on it for real trades. Data providers own their data; you may not copy, resell or redistribute it.",
      ],
    },
    {
      title: "Clubs",
      blocks: [
        {
          list: [
            "Clubs let members put in paper money and vote on trades together. Club rules (like voting thresholds) are set in each club’s settings and are carried out automatically.",
            "Money you put in buys into the club’s mix of stocks. When you withdraw, leave or are removed, your part of each stock and of the cash moves to your own paper account.",
            "Clubs on Cactus are for practice. They are not real investment clubs, partnerships or funds, and nothing in a club creates a legal or financial relationship between members.",
          ],
        },
      ],
    },
    {
      title: "Community rules",
      blocks: [
        "Cactus has a feed, comments, club chats and direct messages. When you use them, you agree not to:",
        {
          list: [
            "Try to manipulate prices or other users, including pump-and-dump schemes, coordinated hype, or false or misleading claims about a company or stock.",
            "Pretend to be someone else, or claim to be a licensed professional when you aren’t.",
            "Harass, threaten, bully or abuse anyone, or post hate speech.",
            "Spam, including repeated posts, unwanted messages, ads, referral links or scams.",
            "Share someone else’s private information without their permission.",
            "Post anything illegal, sexually explicit, violent, or that infringes someone’s copyright, trademark or other rights.",
            "Share inside information or encourage anyone to break securities laws.",
            "Hack, scrape, overload or interfere with the Service, use bots, or get around a ban or a limit.",
            "Create extra accounts, or game rankings, votes or paper-money codes.",
          ],
        },
      ],
    },
    {
      title: "Your posts and content",
      blocks: [
        "You own what you post: posts, comments, messages, photos and club descriptions (“your content”). You give us a worldwide, non-exclusive, royalty-free license to host, store, copy, display, adapt (for example, resize a photo) and share your content as needed to run, improve and promote the Service. This license ends when you delete the content or your account, except for copies other users already shared or quoted, copies kept in backups for a limited time, copies kept with a report, and copies we must keep by law.",
        "You are responsible for your content and promise you have the right to post it. Posts and comments on the feed can be seen by other users. Direct messages and club chats can be seen by the people in them.",
      ],
    },
    {
      title: "Reports, removals and bans",
      blocks: [
        `We may review, hide or remove any content, and may warn, limit, suspend or ban any account, at any time, with or without notice, if we believe it breaks these Terms, puts others at risk, or could cause legal trouble. We aren’t required to monitor content and aren’t responsible for what users post. If you see something that breaks these rules, use Report in the app or email ${mail}. You can also block anyone.`,
        `If you believe content on Cactus infringes your copyright, email ${mail} with the details the Digital Millennium Copyright Act requires. We will remove infringing content and ban repeat infringers.`,
      ],
    },
    {
      title: "Deleting your account",
      blocks: [
        "You can stop using Cactus at any time, and delete your account in the app under Settings, Sign-in & security. Deleting it ends your paper balance, stocks and club memberships; they can’t be restored. The sections on paper money, investment advice, market data, your content (for content already shared) and everything below still apply after your account ends.",
      ],
    },
    {
      title: "The Service is provided “as is”",
      blocks: [
        "Cactus is an early, test version. It may have bugs, go down, lose data or change at any time. We may change, pause or stop any part of the Service. To the fullest extent the law allows, the Service is provided “as is” and “as available”, without warranties of any kind, including warranties of accuracy, merchantability, fitness for a particular purpose and non-infringement.",
      ],
    },
    {
      title: "Limitation of liability",
      blocks: [
        "To the fullest extent the law allows, Cactus and its owners won’t be liable for any indirect, incidental, special, consequential or punitive damages, or for lost profits, lost data, or losses from any real-world investment decision, even if you relied on something you saw on Cactus. Our total liability for any claim about the Service is limited to $100 or the amount you paid us in the past 12 months, whichever is greater. Some states don’t allow some of these limits, so they may not all apply to you.",
      ],
    },
    {
      title: "Your responsibility to us",
      blocks: [
        "If someone makes a claim against us because of your content, your use of the Service or your breaking these Terms, you agree to cover our reasonable costs and losses from it, to the extent the law allows.",
      ],
    },
    {
      title: "Disputes",
      blocks: [
        `These Terms are governed by the laws of Virginia and US federal law, without regard to conflict-of-law rules. Any dispute will be handled in the state courts in Arlington County, Virginia, or the federal courts that serve it, and you and we agree to those courts’ jurisdiction. Before filing a claim, please email ${mail} so we can try to resolve it informally within 30 days.`,
      ],
    },
    {
      title: "Other terms",
      blocks: [
        {
          list: [
            ["Changes:", "We may update these Terms. We will change the effective date and, for important changes, tell you in the app or by email before they take effect. If you keep using Cactus after that, you accept the new Terms."],
            ["Third-party services:", "Cactus relies on other services (like hosting and data providers). Their terms apply to their services."],
            ["Whole agreement:", "These Terms and the Privacy Policy are the whole agreement between you and us about Cactus. If a part is found unenforceable, the rest still applies. Our not enforcing a part isn’t a waiver. You can’t transfer your rights under these Terms; we may transfer ours, for example if Cactus is sold."],
            ["Contact:", `${FOUNDERS}, ${mail}.`],
          ],
        },
      ],
    },
  ],
};

export const privacy: LegalDoc = {
  title: "Privacy Policy",
  intro: `This policy explains what information Cactus collects, how we use it, who we share it with, and the choices you have. Cactus is run by ${FOUNDERS}. Questions go to ${mail}.`,
  sections: [
    {
      title: "What we collect",
      blocks: [
        {
          head: ["What", "Examples"],
          rows: [
            ["Account details", "Email address, password (stored scrambled, never readable by us), name, username (made from your name; you can change it), and which version of the Terms you agreed to and when"],
            ["Test sign-ups", "The email address you leave on our website to join the test, when you left it, your invite link, and which sign-ups came from it"],
            ["Profile and settings", "Profile photo, away hours, notification and privacy choices"],
            ["Social activity", "Posts, comments, likes, the people and stocks you follow, and who you block"],
            ["Messages", "Direct messages and club chat messages"],
            ["Paper trading activity", "Paper balance, trades, stocks, watchlist, and the paper-money code you redeemed"],
            ["Club activity", "Clubs you create or join, amounts you put in and take out, proposals and votes"],
            ["Reports", "Reports you send or that are about you, with a copy of what was reported"],
            ["Feedback", "What you write with the Feedback button or on our website, any screenshot you add, the page you were on, your device and browser type, and your email address if you leave it on the website"],
            ["Device and log data", "IP address, browser and device type, pages requested, dates and times, and error logs, collected automatically by our hosting and database providers"],
            ["Emails to us", "What you write to us"],
          ],
        },
        "You give us most of this, or it comes from your use of the app. We don’t collect your real bank or brokerage details, Social Security number, or precise location. Cactus is not meant for anyone under 18, and we don’t knowingly collect information from children. If we learn we have, we will delete it.",
      ],
    },
    {
      title: "How we use it",
      blocks: [
        {
          list: [
            "To create and run your account, sign you in, and keep it secure.",
            "To invite you to the test and email you about it, if you signed up on our website, and to see which friends came together.",
            "To run the app: carry out paper trades, run clubs and votes, show the feed, and deliver messages and notifications.",
            "To keep Cactus safe: enforce the Terms, look into reports, and stop spam, fraud, cheating and market-manipulation behavior.",
            "To fix bugs and improve the app, including by reading your feedback and writing back to you about it.",
            "To send you service emails, such as password resets and important changes. We don’t send marketing emails without your permission.",
            "To follow the law and respond to valid legal requests.",
          ],
        },
      ],
    },
    {
      title: "What other people can see",
      blocks: [
        {
          list: [
            ["Everyone signed in:", "your name, username, profile photo, posts, comments and likes. Also who you follow and who follows you, unless you turn on Private profile."],
            ["Anyone looking at a public club, or who has a club’s code:", "the club’s name, description, rules, stocks, trades, value and members’ first names. With Private profile on, you show as “Private member”."],
            ["Members of your clubs:", "your name, your share of the club, amounts you put in and take out, your proposals and votes, your away hours, and club chat messages."],
            ["People you message:", "your direct messages."],
            ["Not shown to other users:", "your email address, your own paper balance, stocks and trades, and who you block. Your profile doesn’t list your clubs."],
            ["Only the people who run Cactus:", "feedback you send, with its screenshot."],
            ["People who open your invite link:", "that a friend invited them. The link doesn’t show your name or email address."],
            ["Cactus:", "messages are not end-to-end encrypted, so the people who run Cactus are technically able to read anything stored in our database, including direct messages. We look at private messages only when we need to, for example to handle a report, fix a problem or follow the law."],
          ],
        },
      ],
    },
    {
      title: "Who we share it with",
      blocks: [
        "We do not sell your personal information, and we do not share it for targeted (cross-context behavioral) advertising. We share it only:",
        {
          list: [
            ["With service providers", "that run Cactus for us: [Supabase](https://supabase.com/privacy) (database, sign-in and account emails) and [Vercel](https://vercel.com/legal/privacy-policy) (hosting and server logs). Prices and company logos come from [Finnhub](https://finnhub.io/privacy); our servers fetch them, and we don’t send Finnhub your personal information."],
            ["With other users,", "as described above."],
            ["For legal reasons:", "to comply with the law, a court order or other valid legal process, or to protect the rights, safety or property of users, Cactus or others."],
            ["In a business change:", "if Cactus is sold, merged or transferred (including to a company its owners set up), your information may move to the new owner under this policy."],
          ],
        },
      ],
    },
    {
      title: "Cookies, tracking and Do Not Track",
      blocks: [
        "Cactus uses your browser’s storage to keep you signed in, remember your settings and keep a copy of your activity on your device. We don’t use advertising cookies or third-party analytics, and we don’t track you across other websites. Because we don’t track you across sites, we respond the same way whether or not your browser sends a Do Not Track signal. We don’t allow other companies to collect information about your activity across sites through Cactus.",
      ],
    },
    {
      title: "How long we keep it",
      blocks: [
        "We keep your information while your account is open. When you delete your account in the app, your profile, email, posts, comments, messages, feedback, trades and balance are deleted from our database right away. What stays:",
        {
          list: [
            "Your clubs keep their record of trades, votes and money in and out, without your name.",
            "Alerts already sent to other people may still show your first name.",
            "If something of yours was reported, we may keep the report and a copy of what was reported.",
            "Test sign-ups from our website are separate from your account. We keep them until the test is over, or until you email us to take yours off.",
            "Feedback sent from our website isn’t tied to an account. We keep it until we no longer need it, or until you email us to delete it.",
            "Backups and server logs are kept by our providers for a limited time and then overwritten.",
            "We may keep what we need to follow the law, resolve disputes, or enforce bans.",
          ],
        },
        "If you ask us by email to delete your account, we do it within 30 days.",
      ],
    },
    {
      title: "Your choices",
      blocks: [
        {
          list: [
            ["See and change your information:", "edit your profile and settings in the app."],
            ["Delete posts and chats:", "delete your own posts and comments, and remove a direct-message conversation from your inbox (the other person keeps their copy)."],
            ["Private profile:", "hide your followers, following and clubs from others, in Settings, Profile."],
            ["Block and report:", "block a person, or report a post, comment, message, person or club, from its ••• button."],
            ["Delete your account:", `in Settings, Sign-in & security. If you can’t sign in, email ${mail} from your account’s email address.`],
            ["Get a copy:", `email ${mail} to ask for a copy of your information.`],
          ],
        },
      ],
    },
    {
      title: "Your California privacy rights",
      blocks: [
        "If you live in California, you may have these rights under the California Consumer Privacy Act (CCPA). We extend them to all users:",
        {
          list: [
            ["Right to know", "what personal information we collect, use and share, and to get a copy of it."],
            ["Right to delete", "your personal information, with the exceptions above."],
            ["Right to correct", "information that’s wrong."],
            ["Right to opt out of the sale or sharing", "of your personal information. We don’t sell or share it, so there is nothing to opt out of."],
            ["Right to limit use of sensitive information.", "The only sensitive information we hold is your account login and the contents of your messages, which we use only to run and protect Cactus."],
            ["Right not to be treated differently", "for using these rights."],
          ],
        },
        `To use a right, email ${mail}. We will confirm your identity by checking your account’s email address, and answer within 45 days. You can have an authorized agent ask for you, with your signed permission. In the past 12 months, we collected the categories above for the purposes above and disclosed them only to the service providers named above.`,
        "Under California’s “Shine the Light” law, you may ask whether we share personal information with others for their direct marketing. We don’t.",
      ],
    },
    {
      title: "Security",
      blocks: [
        "We use encrypted connections, scrambled passwords, and database rules that limit what each account can read. No system is perfectly secure, so please use a strong password you don’t use anywhere else.",
      ],
    },
    { title: "Where your data is stored", blocks: ["Cactus is for US users. Our providers may store and process data in the United States and other countries."] },
    {
      title: "Changes to this policy",
      blocks: ["We will post any changes here and update the effective date. For important changes, we will tell you in the app or by email before they take effect."],
    },
    { title: "Contact", blocks: [`${FOUNDERS}, ${mail}.`] },
  ],
};
