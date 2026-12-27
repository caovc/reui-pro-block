// The two reading layouts share the editorial body and use the free ReUI
// Item, Separator and Badge patterns with different byline and author treatments.
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { StoryAvatar } from "./journal-common";
import { contributors, release, type Story } from "./journal-data";
import { useJournalLink } from "./journal-links";

type ReaderProps = { story: Story; feature?: boolean };

function Divider() {
  return <Separator orientation="vertical" className="h-3!" />;
}

export function Byline({ story, feature }: ReaderProps) {
  const author = contributors[story.author];
  return (
    <Item
      variant="muted"
      className={cn(
        "mt-4 w-fit max-w-full flex-nowrap gap-3 rounded-lg border-0 p-3",
        feature && "py-[13px] ps-4 pe-3.5",
      )}
    >
      <ItemMedia>
        <StoryAvatar story={story} className={feature ? "size-8 text-sm" : "size-9 text-sm"} />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0">
        <ItemTitle className="leading-5">{author.name}</ItemTitle>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{story.role ?? author.role}</span>
          <Divider />
          <span>{story.date}</span>
          <Divider />
          <span>{story.minutes} min read</span>
        </div>
      </ItemContent>
    </Item>
  );
}

export function ReadingBody({ story, feature }: ReaderProps) {
  return (
    <div className={feature ? "mt-8 space-y-7" : "mt-6 space-y-6"}>
      {story.sections.map(([heading, ...paragraphs]) => (
        <section key={heading} className="space-y-4">
          <h2 className={cn("text-2xl font-semibold tracking-tight", feature && "mb-3")}>
            {heading}
          </h2>
          {paragraphs.map((text) => (
            <p key={text} className="text-base leading-7 text-muted-foreground">
              {text}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

export function Topics({ story, feature }: ReaderProps) {
  const tags = feature && story === release ? ["UX", "Strategy", "Web Systems"] : story.topics;
  return (
    <div className="flex flex-wrap items-center gap-2 py-8">
      <span className="me-1 text-xs font-medium text-muted-foreground uppercase">Topics</span>
      {tags.map((topic) => (
        <Badge variant="secondary" radius="full" className="px-2 text-xs font-normal" key={topic}>
          {topic}
        </Badge>
      ))}
    </div>
  );
}

export function AboutAuthor({ story, feature }: ReaderProps) {
  const author = contributors[story.author];
  const to = useJournalLink();
  return (
    <div
      className={cn(
        "flex items-start gap-4",
        feature ? "border-t pt-6" : "flex-col sm:flex-row sm:gap-5",
      )}
    >
      <StoryAvatar story={story} className={feature ? "size-11 text-sm" : "size-12 text-sm"} />
      <div className={feature ? "max-w-xl" : "max-w-lg"}>
        {feature ? (
          <p className="text-sm font-semibold">Written by {author.name}</p>
        ) : (
          <>
            <p className="text-xs font-medium text-muted-foreground uppercase">Written by</p>
            <p className="mt-0.5 text-base font-semibold">{author.name}</p>
          </>
        )}
        <p className={cn("text-sm leading-6 text-muted-foreground", feature ? "mt-1" : "mt-2")}>
          {author.bio}
        </p>
        {!feature && (
          <a
            {...to(`author/${story.author}`)}
            aria-label={"More articles by " + author.name}
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          >
            More from {author.name}
            <ArrowRight className="size-4" />
          </a>
        )}
      </div>
    </div>
  );
}

export function StoryMeta({ story }: { story: Story }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
      {story.category}
      <Divider />
      {story.minutes} min read
    </div>
  );
}
