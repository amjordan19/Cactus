import { ActivityTabs } from "@/components/activity/activity-tabs";
import { FeedList } from "@/components/activity/feed-list";

export const metadata = { title: "Feed" };

/** Posts about stocks from people you follow and your clubs. */
export default function FeedPage() {
  return (
    <>
      <ActivityTabs active="feed" />
      <FeedList />
    </>
  );
}
