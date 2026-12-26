// ReUI c-timeline-7 (MIT) dot indicators, extended with owners, files and scores.
import { Badge } from "@/components/reui/badge";
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { Attachment } from "./history-attachment";
import { rolloutItems, tones } from "./history-rollout-data";
import { Score } from "./history-shared";
import type { NotificationsFeedModel } from "./navbar-variants/toolbars/notification-feed-model";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  day: "2-digit",
  timeZone: "UTC",
});

export function RolloutFeed({ model }: { model?: NotificationsFeedModel }) {
  const items = model ? rolloutItems : rolloutItems.slice(0, 4);
  return (
    <Timeline defaultValue={0} className="min-w-0">
      {items.map((item, index) => {
        const [color, subtle, solid] = tones[item.color];
        const read = model?.readIds.includes(item.id);
        const [metric, value] = item.metric;
        return (
          <TimelineItem key={item.id} step={index + 1} className="min-w-0">
            <TimelineHeader>
              <TimelineSeparator className="bg-border group-data-[orientation=vertical]/timeline:h-[calc(100%-1rem)] group-data-[orientation=vertical]/timeline:translate-y-4" />
              <TimelineIndicator
                className={cn(
                  "size-2 border-none group-data-[orientation=vertical]/timeline:top-1",
                  model ? "bg-border" : color,
                )}
              />
              <TimelineDate
                dateTime={item.time}
                className="mb-1 text-[11px] font-semibold uppercase"
              >
                {dateFormat.format(new Date(item.time))}
              </TimelineDate>
              <TimelineTitle className={cn(read && "text-muted-foreground")}>
                <span className="text-muted-foreground">{item.action}</span> {item.target}
              </TimelineTitle>
            </TimelineHeader>
            <TimelineContent className="min-w-0 space-y-2.5">
              <p title={item.summary} className={model ? "truncate" : "text-xs leading-[17px]"}>
                {item.summary}
              </p>
              {(item.file || item.rating) && (
                <div className="flex flex-wrap items-center gap-2 text-foreground">
                  {item.file && (
                    <Attachment
                      file={item.file}
                      onRead={() => {
                        if (model && !read) model.toggleRead(item.id);
                      }}
                    />
                  )}
                  {item.rating && <Score value={item.rating} />}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5 font-medium">
                {item.user}
                <Badge variant={model ? (index % 2 === 0 ? "outline" : solid) : subtle}>
                  {item.tag}
                </Badge>
                <Badge
                  variant={model && index % 2 ? solid : "outline"}
                  className={cn((!model || !(index % 2)) && "text-foreground")}
                >
                  {(!model || !(index % 2)) && (
                    <span className={cn("size-1.5 rounded-full", color)} />
                  )}
                  {model ? (
                    <>
                      <span className="font-normal opacity-80">{metric}</span>
                      {value}
                    </>
                  ) : (
                    value + (index ? " " + metric : "")
                  )}
                </Badge>
              </div>
            </TimelineContent>
          </TimelineItem>
        );
      })}
    </Timeline>
  );
}

export default function RolloutHistory({ block }: { block: BlockMeta }) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto grid min-h-svh w-full max-w-[27rem] min-w-0 content-center px-6 py-8"
    >
      <h1 className="sr-only">{block.name}</h1>
      <RolloutFeed />
    </section>
  );
}
