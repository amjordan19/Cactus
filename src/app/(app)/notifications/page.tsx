import { Island } from "@/components/islands/island";
import { ActivityList } from "@/components/portfolio/sections";
import { clubs, individualActivity } from "@/lib/sample-portfolio";
import { newCount, notices } from "@/lib/sample-notifications";

export const metadata = { title: "Notifications" };

/** Votes, replies and price moves, then your trade history. */
export default function NotificationsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Notifications</h1>
      <Island name="NotificationsList" props={{ items: notices, newCount }} />
      <h2 className="mt-12 mb-1 text-lg font-semibold tracking-tight">Trade history</h2>
      <div className="mt-4 space-y-10">
        <ActivityList title="Individual" items={individualActivity} />
        {clubs.map((c) => (
          <ActivityList key={c.slug} title={c.name} items={c.activity} />
        ))}
      </div>
      <p className="mt-6 text-xs text-subtle">Sample notifications and activity.</p>
    </div>
  );
}
