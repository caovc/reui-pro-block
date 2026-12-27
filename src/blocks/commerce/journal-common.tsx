// ReUI free c-avatar-1 and c-aspect-ratio-1. The reference bylines use
// initials. The images ship with the project, including offline examples.
import { ArrowUpRight } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { cn } from "@/lib/utils";
import { contributors, type Story } from "./journal-data";
import { art } from "./journal-media-data";
import { useJournalLink } from "./journal-links";

export function StoryAvatar({ story, className }: { story: Story; className?: string }) {
  const author = contributors[story.author];
  return (
    <Avatar aria-hidden className={cn("shrink-0", className)}>
      <AvatarFallback className="text-[length:inherit] text-muted-foreground">
        {author.initials}
      </AvatarFallback>
    </Avatar>
  );
}

export function StoryFooter({ story, large = false }: { story: Story; large?: boolean }) {
  const author = contributors[story.author];
  const to = useJournalLink();
  return (
    <div className={cn("flex items-center gap-2", large && "gap-2.5")}>
      <StoryAvatar story={story} className={cn("text-[10px]", large ? "size-8" : "size-7")} />
      <div className="min-w-0">
        <p className={cn("font-medium", large ? "text-sm leading-5" : "text-[13px] leading-4")}>
          {author.name}
        </p>
        <p className="text-xs text-muted-foreground">{story.role ?? author.role}</p>
      </div>
      <a
        {...to(`story/${story.id}`)}
        aria-label={"Read " + (story.indexTitle ?? story.title)}
        className="group ms-auto inline-flex shrink-0 items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
      >
        Read
        <ArrowUpRight className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
      </a>
    </div>
  );
}

export function CoverLink({
  story,
  index = false,
  grayscale = false,
}: {
  story: Story;
  index?: boolean;
  grayscale?: boolean;
}) {
  const to = useJournalLink();
  return (
    <a
      {...to(`story/${story.id}`)}
      aria-label={"Read " + (story.indexTitle ?? story.title)}
      className={cn(
        "group/cover block overflow-hidden bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        !index && !grayscale && "rounded-xl ring-1 ring-foreground/10",
      )}
    >
      <AspectRatio ratio={index ? 16 / 10 : 16 / 9} className="overflow-hidden">
        <img
          {...art[story.cover]}
          draggable={false}
          className={cn(
            "size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover/cover:scale-105 motion-safe:group-focus-visible/cover:scale-105",
            grayscale && "grayscale",
          )}
        />
        {grayscale && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-linear-to-t from-stone-900/50 to-transparent"
          />
        )}
      </AspectRatio>
    </a>
  );
}

export function StoryTitle({ story, className }: { story: Story; className: string }) {
  const to = useJournalLink();
  return (
    <h2 className={className}>
      <a
        {...to(`story/${story.id}`)}
        className="rounded-sm decoration-1 underline-offset-4 hover:underline"
      >
        {story.indexTitle ?? story.title}
      </a>
    </h2>
  );
}

export const journalDescription =
  "Field notes on UX, launch planning, and no-code tools for long-lived web products.";
