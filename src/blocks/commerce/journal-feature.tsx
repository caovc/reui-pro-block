// ReUI free c-aspect-ratio-1, c-card-1, c-item-1 and c-badge-1.
// Mobile has a taller crop, with room for the headline over the cover.
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Card } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import type { BlockProps } from "@/data/types";
import { Journal } from "./journal-archive";
import type { Story } from "./journal-data";
import { useJournalLink } from "./journal-links";
import { art } from "./journal-media-data";
import { readNext } from "./journal-model";
import { AboutAuthor, Byline, ReadingBody, StoryMeta, Topics } from "./journal-reader";

function ReadingRow({ story }: { story: Story }) {
  const to = useJournalLink();
  return (
    <Item asChild className="group flex-nowrap gap-4 rounded-none border-0 px-0 py-4">
      <a {...to(`story/${story.id}`)} aria-label={"Read " + story.title}>
        <ItemContent className="min-w-0">
          <StoryMeta story={story} />
          <ItemTitle className="line-clamp-none text-base leading-snug group-hover:underline">
            {story.title}
          </ItemTitle>
          <ItemDescription className="line-clamp-none text-sm leading-6">
            {story.excerpt}
          </ItemDescription>
        </ItemContent>
        <ArrowRight className="me-0.5 size-5 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
      </a>
    </Item>
  );
}

export function FeatureArticle({ story }: { story: Story }) {
  const to = useJournalLink();
  return (
    <div className="px-6 py-10 sm:py-16">
      <article className="mx-auto max-w-3xl">
        <Card className="relative min-h-[32rem] gap-0 bg-slate-950 py-0 text-white sm:min-h-0">
          <AspectRatio ratio={16 / 9} className="min-h-[32rem] sm:min-h-0">
            <img {...art[story.cover]} className="absolute inset-0 size-full object-cover" />
          </AspectRatio>
          <header className="absolute inset-0 flex flex-col items-start justify-end gap-4 bg-linear-to-t from-gray-950/85 via-gray-950/40 to-gray-950/10 p-5 sm:gap-5 sm:p-8">
            <a
              {...to("blog")}
              className="rounded-sm text-sm font-medium text-slate-200 underline-offset-4 hover:text-white hover:underline"
            >
              Blog
            </a>
            <Badge radius="full" variant="secondary" className="bg-white/95 px-2 text-neutral-900">
              {story.category}
            </Badge>
            <h1
              tabIndex={-1}
              className="text-4xl leading-tight font-semibold tracking-tight wrap-anywhere outline-none sm:text-5xl"
            >
              {story.title}
            </h1>
          </header>
        </Card>
        <Byline story={story} feature />
        <ReadingBody story={story} feature />
        <blockquote className="mt-10 border-y py-5 text-lg leading-8 font-medium sm:text-xl sm:leading-9">
          {story.quote}
        </blockquote>
        <Topics story={story} feature />
        <AboutAuthor story={story} feature />
        <section className="mt-8" aria-label="More From The Blog">
          <h2 className="text-2xl font-semibold tracking-tight">More From The Blog</h2>
          <div className="mt-4 divide-y border-y">
            {readNext(story, true).map((item) => (
              <ReadingRow story={item} key={item.id} />
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}

export default function ArticleDetail({ block }: BlockProps) {
  return <Journal block={block} reader={FeatureArticle} />;
}
