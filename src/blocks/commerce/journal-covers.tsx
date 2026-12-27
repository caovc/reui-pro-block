// One full-bleed link per card, with ReUI c-card-1 and c-badge-1.
import { Circle } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { Journal } from "./journal-archive";
import { journalDescription } from "./journal-common";
import { coverStories, type Story } from "./journal-data";
import { FeatureArticle } from "./journal-feature";
import { useJournalLink } from "./journal-links";
import { art } from "./journal-media-data";

function CoverStory({ story }: { story: Story }) {
  const to = useJournalLink();
  return (
    <Card
      role="article"
      aria-label={story.title}
      className="group relative h-80 gap-0 bg-neutral-900 py-0 text-white sm:h-96 lg:h-[27rem]"
    >
      <img
        {...art[story.cover]}
        className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-focus-within:scale-105 motion-safe:group-hover:scale-105"
      />
      <CardContent className="relative flex h-full flex-col items-start justify-between bg-linear-to-t from-black/90 via-black/15 to-black/5 p-6">
        <Badge radius="full" className="bg-white/95 px-3 text-sm text-black shadow-xs">
          <Circle className="size-2 fill-current" />
          {story.category}
        </Badge>
        <div>
          <p className="text-xs font-medium tracking-widest text-white/80 uppercase">
            {story.tone}
          </p>
          <h2 className="mt-2.5 text-xl font-semibold sm:text-2xl">{story.title}</h2>
        </div>
      </CardContent>
      <a
        {...to(`story/${story.id}`)}
        aria-label={"Read " + story.title}
        className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
      />
    </Card>
  );
}

export default function CoverStoryCards({ block }: BlockProps) {
  return (
    <Journal block={block} reader={FeatureArticle}>
      <div className="px-6 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase">Field Journal</p>
              <h1 className="mt-4 text-4xl leading-none font-semibold tracking-tight sm:text-5xl">
                Insights &amp; <br />
                Field Notes.
              </h1>
            </div>
            <p className="max-w-lg text-base leading-7 sm:text-lg">{journalDescription}</p>
          </header>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {coverStories.map((story) => (
              <CoverStory key={story.id} story={story} />
            ))}
          </div>
        </div>
      </div>
    </Journal>
  );
}
