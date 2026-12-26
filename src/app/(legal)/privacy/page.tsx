import { LegalPage } from "@/components/legal/legal-page";
import { privacy } from "@/lib/legal";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return <LegalPage doc={privacy} other={{ href: "/terms", label: "Terms" }} />;
}
