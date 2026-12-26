import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { CONTACT_EMAIL } from "@/lib/legal";
import { Avatar, friendColor, friends, type Friend } from "./friends";
import { SignUp } from "./sign-up";
import { TourVideo } from "./tour-video";

/** The page's side margins and widest width. */
const wrap = "mx-auto w-full max-w-[1200px] px-[clamp(20px,5vw,64px)]";
const h2 = "text-[clamp(34px,4.4vw,56px)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance";
const quiet = "text-[#c9cbe6] hover:text-white";

const chat: { who: Friend; text: string }[] = [
  { who: "Maya", text: "Should we buy some Costco?" },
  { who: "Sam", text: "Isn’t that expensive?" },
  { who: "Jordan", text: "We’d split it, though. I’m in." },
  { who: "You", text: "Same. Let’s vote on it." },
];

const questions: [string, string][] = [
  ["Is this real money?", "No, it’s practice money, so you can’t cash it out or lose any of your own. You get $10,000 to start, and the stock prices are real."],
  ["Is it one vote per person?", "Yes, no matter how much you put in. Some clubs do set a minimum you have to put in before you can vote."],
  ["How do we sell a stock?", "The same way you buy one. Someone suggests selling it, and the club votes."],
  ["Can I leave a club?", "Yes. Your stocks move to your own account, and you get your part of any leftover cash back."],
  ["Can I buy stocks on my own too?", "Yes. You have your own account, separate from your clubs."],
  ["Does Cactus tell us what to buy?", "No. We don’t give investment advice."],
  ["Who can join the test?", "You need to live in the U.S. and be 18 or older. Leave your email and we’ll send you an invite when the test starts. We don’t sell your data."],
];

function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-[11px] font-semibold tracking-[-0.03em] text-white", className)}>
      <LogoMark className="h-[30px]" />
      Cactus
    </span>
  );
}

function Message({ who, text }: { who: Friend; text: string }) {
  const mine = who === "You";
  return (
    <li className={cn("flex items-end gap-2.5 min-[641px]:gap-3", mine && "flex-row-reverse")}>
      <Avatar who={who} className="size-10 tiny:size-9 min-[641px]:size-[clamp(56px,5vw,68px)]" />
      <div className={cn("flex min-w-0 flex-col gap-0.5 min-[641px]:gap-[5px]", mine ? "items-end" : "items-start")}>
        <span className="px-1.5 text-[13px] leading-4 text-[#c9cbe6] short:sr-only min-[641px]:text-sm">{who}</span>
        <span
          className={cn(
            "rounded-[19px] px-3.5 py-2 text-[17px] leading-[1.3] font-medium text-[#03031c] tiny:py-[7px] tiny:text-base min-[641px]:rounded-[22px] min-[641px]:py-3 min-[641px]:text-[clamp(17px,1.4vw,19px)]",
            mine ? "rounded-br-md bg-[#0af97a]" : "rounded-bl-md bg-white",
          )}
        >
          {text}
        </span>
      </div>
    </li>
  );
}

function Vote({ yes }: { yes: boolean }) {
  return (
    <span className={cn("flex items-center gap-[3px] text-[15px] font-semibold", yes ? "text-[#007a36]" : "text-[#c90d25]")}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[15px]">
        <path d={yes ? "m5 12.5 4.5 4.5L19 7.5" : "M6.5 6.5l11 11M17.5 6.5l-11 11"} />
      </svg>
      {yes ? "Yes" : "No"}
    </span>
  );
}

function Hero() {
  return (
    <div className="bg-[#03031c] text-white">
      <header className={cn(wrap, "flex min-h-14 items-center justify-between gap-5 min-[641px]:min-h-20")}>
        <Brand className="min-h-11 text-[23px]" />
        <nav aria-label="Main" className="hidden items-center gap-[30px] text-base font-medium min-[641px]:flex">
          <a href="#how" className={cn(quiet, "flex min-h-11 items-center")}>
            How it works
          </a>
          <a href="#questions" className={cn(quiet, "flex min-h-11 items-center")}>
            Questions
          </a>
          <a href="#signup" className="flex min-h-11 items-center rounded-full bg-[#0af97a] px-5 font-semibold whitespace-nowrap text-[#03031c] hover:bg-[#5cffab]">
            Join the test
          </a>
        </nav>
      </header>
      <section className={cn(wrap, "grid items-center gap-[22px] pt-1.5 pb-6 min-[641px]:gap-[clamp(40px,6vw,90px)] min-[641px]:pt-[clamp(8px,3vw,36px)] min-[641px]:pb-[clamp(44px,6vw,80px)] min-[888px]:grid-cols-2")}>
        <div className="flex min-w-0 flex-col items-start gap-3.5 min-[641px]:gap-[26px]">
          <h1 className="text-[clamp(36px,10.4vw,44px)] leading-none tiny:text-[36px] min-[641px]:text-[clamp(44px,5vw,66px)] font-semibold tracking-[-0.045em] text-balance">Turn your group chat into an investment club.</h1>
          <p className="max-w-[440px] text-[17px] leading-[1.4] text-pretty min-[641px]:text-xl min-[641px]:leading-[1.45] text-[#c9cbe6]">Start a club with your friends and vote on which stocks to buy together.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3.5">
            <a href="#signup" className="inline-flex min-h-12 min-[641px]:min-h-[52px] items-center rounded-full bg-[#0af97a] px-[26px] text-[17px] font-semibold text-[#03031c] hover:bg-[#5cffab]">
              Join the test
            </a>
            <a href="#video" className={cn(quiet, "flex min-h-12 min-[641px]:min-h-[52px] items-center text-[17px] font-medium underline underline-offset-4")}>
              Watch the video
            </a>
          </div>
        </div>
        <div className="flex w-full max-w-[480px] min-w-0 flex-col gap-3 justify-self-center min-[641px]:gap-4">
          <ul className="flex flex-col gap-2 min-[641px]:gap-4">
            {chat.map((m) => (
              <Message key={m.who} {...m} />
            ))}
          </ul>
          {/* Phones get the result in one line, so the whole top fits on the first screen. */}
          <div className="flex items-center justify-between gap-3 rounded-[19px] bg-white py-2 pr-2 pl-3.5 text-[#03031c] min-[641px]:hidden">
            <p className="text-[17px] leading-[1.2] font-semibold tracking-[-0.02em]">Buy 1 share of Costco</p>
            <span className="rounded-full bg-[#0af97a] px-3 py-1 text-[15px] font-semibold whitespace-nowrap">Passed 3 to 1</span>
          </div>
          <div className="mt-2 hidden rounded-[28px] bg-white p-5 text-[#03031c] min-[641px]:block">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[clamp(19px,1.8vw,23px)] leading-[1.2] font-semibold tracking-[-0.025em]">Buy 1 share of Costco</p>
              <span className="rounded-full bg-[#0af97a] px-3.5 py-[7px] text-base leading-normal font-semibold">Passed</span>
            </div>
            <ul className="mt-4 grid grid-cols-4 gap-2 border-t border-[#dcdcec] pt-4">
              {friends.map((who) => (
                <li key={who} className="flex min-w-0 flex-col items-center gap-1.5">
                  <Avatar who={who} className="size-11" />
                  <span className="sr-only">{who}: </span>
                  <Vote yes={who !== "Sam"} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

const tones = {
  green: "bg-[#0af97a] text-[#03031c]",
  gray: "bg-[#f1f1f8] text-[#03031c]",
  red: "bg-[#fd232f] text-[#03031c]",
  navy: "bg-[#03031c] text-white",
};

function Step({ n, tone, title, text, children }: { n: number; tone: keyof typeof tones; title: string; text: string; children: React.ReactNode }) {
  return (
    <li className={cn("flex min-w-0 flex-col justify-between gap-7 rounded-[40px] px-[clamp(20px,3.4vw,40px)] py-[clamp(28px,3.4vw,40px)]", tones[tone])}>
      <div className="flex min-w-0 flex-col gap-3.5">
        <span
          aria-hidden="true"
          className={cn("flex size-11 items-center justify-center rounded-full text-[21px] font-semibold", tone === "navy" ? "bg-[#0af97a] text-[#03031c]" : "bg-[#03031c] text-white")}
        >
          {n}
        </span>
        <h3 className="mt-1 text-[clamp(34px,3.4vw,44px)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance">{title}</h3>
        <p className="text-lg leading-[1.45] font-medium text-pretty">{text}</p>
      </div>
      {children}
    </li>
  );
}

/** A picture from the app, always whole, on a white rounded card. */
function Screen({ className, ...img }: { src: string; width: number; height: number; alt: string; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[400px] overflow-hidden rounded-[28px] bg-white", className)}>
      <Image {...img} alt={img.alt} unoptimized className="block h-auto w-full" />
    </div>
  );
}

const putIn: Record<Friend, number> = { Maya: 4000, Sam: 1000, Jordan: 3000, You: 3000 };

function HowItWorks() {
  return (
    <section id="how" className={cn(wrap, "py-[clamp(64px,8vw,110px)]")}>
      <h2 className={h2}>How it works.</h2>
      <ol className="mt-[clamp(28px,3vw,44px)] grid gap-5 min-[888px]:grid-cols-2">
        <Step n={1} tone="green" title="Start a club, or join one." text="Invite your friends, or find a public club.">
          <div className="flex flex-col gap-[22px] rounded-[28px] bg-white px-[22px] py-6">
            <p className="text-[22px] font-semibold tracking-[-0.025em]">Group Chat Capital</p>
            <ul className="grid grid-cols-4 gap-2">
              {friends.map((who) => (
                <li key={who} className="flex flex-col items-center gap-2 text-[15px] font-medium">
                  <Avatar who={who} className="size-[clamp(52px,5vw,64px)]" />
                  {who}
                </li>
              ))}
            </ul>
          </div>
        </Step>
        <Step n={2} tone="gray" title="Put in what you want." text="The more you put in, the more of each stock you own.">
          <ul className="grid grid-cols-4 items-end gap-2 rounded-[28px] bg-white px-4 pt-6 pb-5">
            {friends.map((who) => (
              <li key={who} className="flex flex-col items-center gap-[9px]">
                <span className="text-base font-semibold tracking-[-0.01em]">${putIn[who].toLocaleString("en-US")}</span>
                <span className="w-11 rounded-[15px]" style={{ height: (putIn[who] / 1000) * 30, background: who === "Maya" ? "#fd232f" : friendColor(who) }} />
                <Avatar who={who} className="size-10" />
                <span className="sr-only">{who}</span>
              </li>
            ))}
          </ul>
        </Step>
        <Step n={3} tone="red" title="Find a stock." text="Any stock you like. Need ideas? Check the feed.">
          <Screen src="/site/feed-2.jpg" width={780} height={732} alt="Two posts in the Cactus feed, about Coca-Cola and Costco stock" className="pt-0.5 pb-2.5 min-[888px]:hidden" />
          <Screen src="/site/feed-3.jpg" width={780} height={1050} alt="Three posts in the Cactus feed, about Coca-Cola, Costco and Apple stock" className="pt-0.5 pb-2.5 max-[887px]:hidden" />
        </Step>
        <Step n={4} tone="gray" title="Suggest it to your club." text="Tell them how many shares to buy, and why you like it.">
          <Screen src="/site/proposal.jpg" width={780} height={1056} alt="A proposal to buy one share of Costco, with the note: We all shop there anyway" className="pt-0.5 pb-2" />
        </Step>
        <Step n={5} tone="navy" title="Vote on it." text="Your club decides how many yes votes it takes.">
          <Screen
            src="/site/vote.jpg"
            width={780}
            height={1010}
            alt="The club’s vote on one share of Costco. It passed with 3 yes and 1 no, and Maya, Sam and Jordan talk it over below"
          />
        </Step>
        <Step n={6} tone="green" title="Own it together." text="If it passes, you each own part of it.">
          <Screen src="/site/stake.jpg" width={675} height={1042} alt="One member’s stake of $3,106.04, split into shares of five stocks" className="pt-1 pb-1.5" />
        </Step>
      </ol>
    </section>
  );
}

function Questions() {
  return (
    <section
      id="questions"
      className={cn(wrap, "grid items-start gap-x-[clamp(40px,6vw,88px)] gap-y-6 pt-[clamp(8px,2vw,24px)] pb-[clamp(64px,8vw,110px)] min-[888px]:grid-cols-2")}
    >
      <h2 className={h2}>Questions.</h2>
      <div className="min-w-0 divide-y divide-[#dcdcec] border-y border-[#dcdcec]">
        {questions.map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex min-h-[66px] cursor-pointer list-none items-center justify-between gap-4 text-[19px] leading-tight font-semibold tracking-[-0.015em] [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown aria-hidden="true" className="size-5 shrink-0 group-open:rotate-180" />
            </summary>
            <p className="pr-[30px] pb-6 text-[17px] text-pretty text-[#4c4c6d]">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * The website: what Cactus is, and the sign-up for the test. Always light,
 * whatever look the app is set to. `invited` is for a friend's link.
 */
export function Landing({ invited = false }: { invited?: boolean }) {
  return (
    <main className="overflow-x-clip bg-white text-[17px] leading-normal text-[#03031c] scheme-light">
      <Hero />
      <HowItWorks />
      <Questions />
      <section className="bg-[#f1f1f8]">
        <div className={cn(wrap, "flex flex-col gap-[clamp(26px,3.4vw,44px)] py-[clamp(60px,7vw,96px)]")}>
          <h2 className={h2}>Cactus in 75 seconds.</h2>
          <TourVideo className="relative aspect-video overflow-hidden rounded-[clamp(18px,2.4vw,32px)] bg-[#03031c]" />
        </div>
      </section>
      <section className="bg-[#03031c] text-white">
        <div className={cn(wrap, "grid items-center gap-x-[clamp(40px,6vw,88px)] gap-y-7 pt-[clamp(64px,8vw,110px)] pb-[clamp(56px,8vw,110px)] min-[888px]:grid-cols-2")}>
          <div className="flex min-w-0 flex-col gap-[18px]">
            <h2 id="signup" className={cn(h2, "scroll-mt-7 text-[clamp(38px,4.2vw,56px)]")}>
              <span className="block text-balance">Money doesn’t grow on trees,</span> <span className="block">it grows on Cactus.</span>
            </h2>
            <p className="text-lg leading-[1.45] text-[#c9cbe6]">For now, it’s all practice money.</p>
          </div>
          <SignUp invited={invited} />
        </div>
      </section>
      <footer className="border-t border-[#23234d] bg-[#03031c] text-[15px] text-[#c9cbe6]">
        <div className={cn(wrap, "flex flex-col gap-3.5 pt-7 pb-11")}>
          <Brand className="gap-2.5 text-[21px]" />
          <div className="flex flex-wrap gap-x-[26px] gap-y-1 [&>a]:flex [&>a]:min-h-11 [&>a]:items-center [&>a]:underline [&>a]:hover:text-white">
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </div>
          <p className="max-w-[720px] text-sm leading-[1.55] text-pretty">
            The accounts shown are samples with practice money. Not investment advice. Cactus isn’t a bank, broker-dealer, investment adviser or investment company. ©&nbsp;2026&nbsp;Cactus
          </p>
        </div>
      </footer>
    </main>
  );
}
