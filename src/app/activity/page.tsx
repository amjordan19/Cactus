import { ActivityTabs } from "@/components/activity/activity-tabs";
import { ActivityList } from "@/components/portfolio/sections";
import { clubs, individualActivity } from "@/lib/sample-portfolio";

export const metadata = { title: "Activity" };

/** Your timeline: your own trades, then what happened in each club. */
export default function ActivityPage() {
  return (
    <>
      <ActivityTabs active="activity" />
      <div className="max-w-2xl space-y-10">
        <ActivityList title="Individual" items={individualActivity} />
        {clubs.map((c) => (
          <ActivityList key={c.slug} title={c.name} items={c.activity} />
        ))}
        <p className="text-xs text-subtle">Sample activity.</p>
      </div>
    </>
  );
}
