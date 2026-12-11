import { Island } from "@/components/islands/island";
import { newCount, notices } from "@/lib/sample-notifications";

export const metadata = { title: "Notifications" };

/** Votes, replies and price moves, then your trade history. */
export default function NotificationsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Notifications</h1>
      <Island name="NotificationsList" props={{ items: notices, newCount }} />
      <h2 className="mt-12 mb-4 text-lg font-semibold tracking-tight">Trade history</h2>
      <Island name="BookActivity" props={{ book: "me", title: "Individual" }} />
    </div>
  );
}
