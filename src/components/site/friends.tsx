import { cn } from "@/lib/cn";

/** The four friends drawn on the website. */
export type Friend = "Maya" | "Sam" | "Jordan" | "You";
export const friends: Friend[] = ["Maya", "Sam", "Jordan", "You"];

const INK = "#1b1430";
const Eyes = () => (
  <>
    <circle cx="40.5" cy="47" r="2.6" fill={INK} />
    <circle cx="55.5" cy="47" r="2.6" fill={INK} />
  </>
);
const Mouth = ({ d = "M42 57.5c3 4 9 4 12 0" }: { d?: string }) => <path d={d} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />;
/** Shirt, neck and head, in that order. */
const Body = ({ shirt, neck, skin }: { shirt: string; neck: string; skin: string }) => (
  <>
    <path d="M12 100c0-17 14-25 36-25s36 8 36 25z" fill={shirt} />
    <path d="M40 60h16v15a8 8 0 0 1-16 0z" fill={neck} />
    <rect x="29" y="24" width="38" height="45" rx="19" fill={skin} />
  </>
);

const faces: Record<Friend, { bg: string; face: React.ReactNode }> = {
  Maya: {
    bg: "#ff8a91",
    face: (
      <>
        <path d="M22 44a26 26 0 0 1 52 0v32a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6z" fill="#33202b" />
        <Body shirt="#2c3f9e" neck="#dda179" skin="#f0bd97" />
        <path d="M28 45c0-15 8-23 20-23s20 8 20 23c-9-1-16-5-20-12-4 7-11 11-20 12z" fill="#33202b" />
        <Eyes />
        <Mouth />
      </>
    ),
  },
  Sam: {
    bg: "#b9c2f7",
    face: (
      <>
        <Body shirt="#fd232f" neck="#e2b494" skin="#f6d3b8" />
        <path d="M27 38c0-15 8-23 21-23s21 8 21 23z" fill="#03031c" />
        <rect x="24" y="33" width="48" height="9" rx="4.5" fill="#2f2f5e" />
        <Eyes />
        <Mouth d="M43 59h10" />
      </>
    ),
  },
  Jordan: {
    bg: "#ffcf4a",
    face: (
      <>
        <circle cx="48" cy="36" r="27" fill="#241713" />
        <Body shirt="#1d8a5a" neck="#744528" skin="#8d5838" />
        <path d="M27 44V22h42v22c-4-7-11-9-21-9s-17 2-21 9z" fill="#241713" />
        <Eyes />
        <Mouth />
      </>
    ),
  },
  You: {
    bg: "#0af97a",
    face: (
      <>
        <Body shirt="#5a4bd6" neck="#b67a4e" skin="#cf9264" />
        <path
          d="M28.2 47V37.5C28.2 25 36 17.5 48 17.5S67.8 25 67.8 37.5V47a1.8 1.8 0 0 1-3.6 0c0-5-1.7-9-5.2-11.5H37c-3.5 2.5-5.2 6.5-5.2 11.5a1.8 1.8 0 0 1-3.6 0z"
          fill="#14141f"
        />
        <Eyes />
        <g fill="none" stroke={INK} strokeWidth="2.2">
          <circle cx="40.5" cy="46.8" r="5.6" />
          <circle cx="55.5" cy="46.8" r="5.6" />
          <path d="M46 45.8q2-1.4 4 0M35 45.8L30 44.6M61 45.8L66 44.6" />
        </g>
        <Mouth />
      </>
    ),
  },
};

export const friendColor = (who: Friend) => faces[who].bg;

export function Avatar({ who, className }: { who: Friend; className?: string }) {
  return (
    <svg viewBox="10 7 76 76" aria-hidden="true" className={cn("block shrink-0 rounded-full", className)}>
      <rect width="96" height="96" fill={faces[who].bg} />
      {faces[who].face}
    </svg>
  );
}
