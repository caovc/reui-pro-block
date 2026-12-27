// Adapted from ReUI free c-carousel-4 and c-carousel-11, MIT (c) Keenthemes.
// Read the real Embla snap count on both selection and reinitialization so the
// progress line follows the trailing article after a breakpoint change.
import { useCallback, useState, useSyncExternalStore } from "react";
import { Circle } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";
import { Progress } from "@/components/ui/progress";
import type { BlockProps } from "@/data/types";
import { Journal } from "./journal-archive";
import { CoverLink, StoryTitle } from "./journal-common";
import { sliderStories, type Story } from "./journal-data";
import { useJournalLink } from "./journal-links";
import { visibleStories } from "./journal-model";
import { NextArticle } from "./journal-next";

function Slide({ story }: { story: Story }) {
  const to = useJournalLink();
  return (
    <Card
      role="article"
      aria-label={story.title}
      className="gap-4 overflow-visible bg-transparent py-0 ring-0"
    >
      <CoverLink story={story} />
      <CardContent className="space-y-2 px-0">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
          <Badge
            asChild
            className="gap-1.5 border-0 bg-transparent px-0 font-semibold text-foreground"
          >
            <a
              {...to(`category/${story.category}`)}
              aria-label={"View " + story.category + " articles"}
              className="underline-offset-4 hover:underline"
            >
              <Circle className="size-1.5 fill-current" />
              {story.category}
            </a>
          </Badge>
          <span aria-hidden>/</span>
          <span>{story.minutes} min read</span>
        </div>
        <StoryTitle story={story} className="text-lg font-semibold sm:text-xl" />
      </CardContent>
    </Card>
  );
}

function ArticleRail() {
  const [api, setApi] = useState<CarouselApi>();
  const subscribe = useCallback(
    (notify: () => void) => {
      api?.on("select", notify).on("reInit", notify);
      return () => {
        api?.off("select", notify).off("reInit", notify);
      };
    },
    [api],
  );
  const current = useSyncExternalStore(
    subscribe,
    () => api?.selectedScrollSnap() ?? 0,
    () => 0,
  );
  const snaps = useSyncExternalStore(
    subscribe,
    () => api?.scrollSnapList().length ?? 0,
    () => 0,
  );
  const { start, end, label, value } = visibleStories(sliderStories.length, snaps, current);
  return (
    <Carousel
      setApi={setApi}
      opts={{
        align: "start",
        slidesToScroll: 1,
        breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
      }}
      onKeyDown={(event) => {
        // The link in the outgoing slide becomes inert. Keep arrow-key
        // navigation available as the next set of articles comes into view.
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.currentTarget.focus({ preventScroll: true });
        }
      }}
      aria-label="Featured articles"
      tabIndex={0}
      className="mx-auto max-w-7xl rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <header className="flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase">Blog</p>
          <h1 className="mt-2.5 text-3xl font-semibold tracking-tight sm:text-[2.375rem] sm:leading-[1.125]">
            Notes &amp; Insights
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <CarouselPrevious
            aria-label="Previous articles"
            className="static size-10 rounded-full"
          />
          <CarouselNext
            aria-label="Next articles"
            variant="default"
            className="static size-10 rounded-full"
          />
        </div>
      </header>
      <div className="my-5 sm:mt-7 sm:mb-6">
        <Progress
          value={value}
          aria-label={label}
          aria-valuetext={label}
          className="h-px rounded-none motion-reduce:**:data-[slot=progress-indicator]:transition-none"
        />
        <span role="status" className="sr-only">
          {label}
        </span>
      </div>
      <CarouselContent className="-ml-5">
        {sliderStories.map((story, i) => {
          const outside = i < start || i >= end;
          return (
            <CarouselItem
              key={story.id}
              aria-label={i + 1 + " of " + sliderStories.length}
              inert={outside}
              aria-hidden={outside}
              className="basis-full pl-5 sm:basis-1/2 lg:basis-1/3"
            >
              <Slide story={story} />
            </CarouselItem>
          );
        })}
      </CarouselContent>
    </Carousel>
  );
}

export default function ArticleSlider({ block }: BlockProps) {
  return (
    <Journal block={block} reader={NextArticle}>
      <div className="px-6 py-8 sm:py-12">
        <ArticleRail />
      </div>
    </Journal>
  );
}
