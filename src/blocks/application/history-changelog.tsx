// Free ReUI c-timeline-2 (MIT), keeping the date rail beside the release on larger screens.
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
import { HistoryHeading } from "./history-shared";

const releases = [
  {
    month: "2025-05",
    date: "May 2025",
    title: "v2.5 Release Channels",
    summary: "Roll out a change to a pilot group before making it available to the whole team.",
    type: "New",
    impact: "Team Rollout",
    changes: ["Channel Permissions", "Scheduled Publishing"],
  },
  {
    month: "2025-04",
    date: "Apr 2025",
    title: "v2.4 AI Assist",
    summary: "Prepare a first review with reusable prompts and a summary of the latest changes.",
    type: "New",
    impact: "Faster Reviews",
    changes: ["Prompt Library", "Review Summaries"],
  },
  {
    month: "2025-03",
    date: "Mar 2025",
    title: "v2.3 Theme Studio",
    summary: "Compare colors and spacing across component states before exporting a stylesheet.",
    type: "Improved",
    impact: "Design Systems",
    changes: ["Token Previews", "CSS Export"],
  },
  {
    month: "2025-02",
    date: "Feb 2025",
    title: "v2.2 Live Editing",
    summary: "See who is editing a section and restore a local draft after a connection drops.",
    type: "Improved",
    impact: "Collaboration",
    changes: ["Presence Labels", "Draft Recovery"],
  },
] as const;
const tags = {
  New: ["invert-light", "outline"],
  Improved: ["focus-light", "invert-light"],
  Fixed: ["success-light", "success-outline"],
  Security: ["destructive-light", "destructive-outline"],
} as const;
const changes = ["focus-light", "warning-light", "success-light", "invert-light"] as const;

export default function ChangelogHistory({ block }: { block: BlockMeta }) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto grid min-h-svh w-full max-w-[37rem] content-center gap-6 px-6 py-12"
    >
      <div className="sm:ms-28">
        <HistoryHeading
          title="Release Changelog"
          description="Recent releases, fixes, and platform updates."
        />
      </div>
      <Timeline defaultValue={1}>
        {releases.map((release, index) => (
          <TimelineItem
            key={release.month}
            step={index + 1}
            className="sm:group-data-[orientation=vertical]/timeline:ms-28 group-data-[orientation=vertical]/timeline:not-last:pb-8"
          >
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineDate
                dateTime={release.month}
                className="sm:group-data-[orientation=vertical]/timeline:absolute sm:group-data-[orientation=vertical]/timeline:-left-32 sm:group-data-[orientation=vertical]/timeline:w-20 sm:group-data-[orientation=vertical]/timeline:text-right"
              >
                {release.date}
              </TimelineDate>
              <TimelineTitle className="sm:-mt-0.5">{release.title}</TimelineTitle>
              <TimelineIndicator />
            </TimelineHeader>
            <TimelineContent>
              <p>{release.summary}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5 text-foreground">
                <Badge variant={tags[release.type][0]}>{release.type}</Badge>
                <Badge variant={tags[release.type][1]}>{release.impact}</Badge>
                {release.changes.map((change, i) => (
                  <Badge key={change} variant={changes[(index + i) % changes.length]}>
                    {change}
                  </Badge>
                ))}
              </div>
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </section>
  );
}
