import { SegmentedTabs } from "@/components/ui/segmented-tabs";

/** Switch at the top of Activity: your timeline or the social feed. */
export function ActivityTabs({ active }: { active: "activity" | "feed" }) {
  return (
    <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{active === "feed" ? "Feed" : "Activity"}</h1>
      <SegmentedTabs
        label="Activity or feed"
        active={active}
        tabs={[
          { key: "activity", label: "Activity", href: "/activity" },
          { key: "feed", label: "Feed", href: "/activity/feed" },
        ]}
      />
    </div>
  );
}
