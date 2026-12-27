// ReUI c-card-1 and c-avatar-1. The cover, heading and footer are
// independent links to the same local post.
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { Journal } from "./journal-archive";
import { CoverLink, StoryFooter, StoryTitle } from "./journal-common";
import { indexStories, release, type Story } from "./journal-data";
import { NextArticle } from "./journal-next";

function PostCard({ story }: { story: Story }) {
  const latest = story === release;
  return (
    <Card role="article" aria-label={story.indexTitle} className="min-w-0 gap-0 py-0">
      <CoverLink story={story} index />
      <CardContent className="flex grow flex-col px-4 pt-6 pb-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>{latest ? "May 28, 2026" : story.date}</span>
          <span aria-hidden>·</span>
          <span>{latest ? 5 : story.minutes} min read</span>
        </div>
        <StoryTitle
          story={story}
          className="mt-2 line-clamp-2 text-base leading-snug font-semibold"
        />
        <p className="mt-1 mb-2 line-clamp-2 text-sm leading-snug text-muted-foreground">
          {latest
            ? "A faster board engine and saved views that remember how you work."
            : story.excerpt}
        </p>
        <Separator className="mt-auto mb-3 bg-border/60" />
        <StoryFooter story={story} />
      </CardContent>
    </Card>
  );
}

export default function BlogIndex({ block }: BlockProps) {
  return (
    <Journal block={block} reader={NextArticle}>
      <div className="px-6 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <header>
            <p className="text-xs font-medium text-muted-foreground">Blog</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              News, Insights, Field Notes
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Product updates, engineering write-ups, and design notes from the Daymark team.
            </p>
          </header>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {indexStories.map((story) => (
              <PostCard key={story.id} story={story} />
            ))}
          </div>
        </div>
      </div>
    </Journal>
  );
}
