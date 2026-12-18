import { Island } from "@/components/islands/island";
import { NewsList } from "@/components/news/news-list";
import { SectionTitle } from "@/components/portfolio/sections";
import { allStories, findStory } from "@/lib/news";

export async function generateStaticParams() {
  return (await allStories()).map((n) => ({ id: n.id }));
}

export async function generateMetadata({ params }: PageProps<"/news/[id]">) {
  const { id } = await params;
  const { story } = await findStory(id);
  return { title: story?.headline ?? "News" };
}

/** A news story inside Cactus: headline, summary, ticker, share and comments. */
export default async function NewsPage({ params }: PageProps<"/news/[id]">) {
  const { id: param } = await params;
  const { id, story, related } = await findStory(param);
  return (
    <div className="max-w-2xl">
      <Island name="NewsArticle" props={{ id, story }} />
      {related.length > 0 && (
        <section className="mt-12">
          <SectionTitle>More on {story?.symbol}</SectionTitle>
          <NewsList items={related} />
        </section>
      )}
    </div>
  );
}
