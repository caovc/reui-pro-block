// ReUI c-frame-2. Stacking the cover and body panels keeps the byline
// outside the white surface. Only the cover zooms, retaining grayscale.
import { Frame, FramePanel, FrameFooter } from "@/components/reui/frame";
import type { BlockProps } from "@/data/types";
import { Journal } from "./journal-archive";
import { CoverLink, StoryFooter, StoryTitle, journalDescription } from "./journal-common";
import { newsStories, type Story } from "./journal-data";
import { useJournalLink } from "./journal-links";
import { NextArticle } from "./journal-next";

function NewsFrame({ story }: { story: Story }) {
  const to = useJournalLink();
  return (
    <Frame role="article" aria-label={story.title} stacked className="min-w-0">
      <FramePanel fit className="p-0">
        <CoverLink story={story} grayscale />
      </FramePanel>
      <FramePanel className="p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <a
            {...to(`category/${story.category}`)}
            className="rounded-sm font-medium underline-offset-4 hover:underline"
          >
            {story.category}
          </a>
          <span className="text-muted-foreground">{story.date}</span>
        </div>
        <StoryTitle story={story} className="mt-2.5 line-clamp-2 text-lg font-semibold" />
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{story.excerpt}</p>
      </FramePanel>
      <FrameFooter className="px-4 py-2">
        <StoryFooter story={story} large />
      </FrameFooter>
    </Frame>
  );
}

export default function NewsAndInsights({ block }: BlockProps) {
  return (
    <Journal block={block} reader={NextArticle}>
      <div className="px-4 py-8 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <header className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Design Journal</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              News &amp; Insights
            </h1>
            <p className="text-base leading-7 text-muted-foreground">{journalDescription}</p>
          </header>
          <div className="mt-5 grid gap-4 sm:mt-6 sm:grid-cols-2 lg:grid-cols-3">
            {newsStories.map((story) => (
              <NewsFrame story={story} key={story.id} />
            ))}
          </div>
        </div>
      </div>
    </Journal>
  );
}
