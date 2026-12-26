import { LegalPage } from "@/components/legal/legal-page";
import { terms } from "@/lib/legal";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return <LegalPage doc={terms} other={{ href: "/privacy", label: "Privacy Policy" }} />;
}
