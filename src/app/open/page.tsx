import { OpenApp } from "@/components/auth/open-app";

export const metadata = { robots: { index: false } };

/** Where src/proxy.ts sends anyone without a pass: gets one, or sends them to the right place. */
export default function Page() {
  return <OpenApp />;
}
