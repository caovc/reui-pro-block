// Free ReUI c-timeline-6 (MIT) pipeline with independently collapsible milestone frames.
import {
  Calendar,
  Check,
  ChevronRight,
  Circle,
  Flag,
  LayoutDashboard,
  MessageSquare,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import {
  Timeline,
  TimelineContent,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Spinner } from "@/components/ui/spinner";
import type { BlockMeta } from "@/data/types";
import { HistoryAvatar, HistoryHeading, Participants } from "./history-shared";

const milestones = [
  {
    title: "Contract Signed",
    owner: "Mara Reed",
    role: "Revenue Operations",
    priority: "High",
    status: "Complete",
    area: "Contracts",
    task: "Subscription Agreement",
    summary:
      "Both parties signed the renewal. The seat allocation and billing contact are on file.",
    team: ["Mara Reed", "Leo Park"],
    comments: 2,
    due: "Yesterday",
  },
  {
    title: "Workspace Provisioning",
    owner: "Nia Patel",
    role: "Implementation Lead",
    priority: "Medium",
    status: "Pending",
    area: "Identity Setup",
    task: "Admin Group Mapping",
    summary: "Match directory groups to workspace roles before inviting the first administrators.",
    team: ["Nia Patel", "Leo Park", "Mara Reed", "Tess Avery"],
    comments: 3,
    due: "Today",
  },
  {
    title: "Launch Readiness",
    owner: "Tess Avery",
    role: "Account Executive",
    priority: "High",
    status: "Upcoming",
    area: "Training",
    task: "Admin Kickoff",
    summary:
      "Confirm the first training session and walk the support lead through the launch plan.",
    team: ["Tess Avery", "Nia Patel", "Emil Soto"],
    comments: 1,
    due: "Tomorrow",
  },
] as const;
const current = milestones.findIndex((item) => item.status === "Pending");
const status = {
  Complete: "success-light",
  Pending: "warning-light",
  Upcoming: "secondary",
} as const;

function MilestoneFrame({ item }: { item: (typeof milestones)[number] }) {
  return (
    <Frame stacked dense spacing="sm">
      <Collapsible defaultOpen={item.status === "Pending"}>
        <FrameHeader className="p-0">
          <CollapsibleTrigger
            className="group/owner flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-start text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={"Toggle " + item.title + " details"}
          >
            <HistoryAvatar name={item.owner} />
            <span>
              {item.owner} / {item.role}
            </span>
            <ChevronRight className="ms-auto size-4 shrink-0 transition-transform group-aria-expanded/owner:rotate-90 motion-reduce:transition-none" />
          </CollapsibleTrigger>
        </FrameHeader>
        <CollapsibleContent>
          <FramePanel className="space-y-3 text-foreground">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant={item.priority === "High" ? "destructive-light" : "focus-light"}>
                <Flag /> {item.priority}
              </Badge>
              <Badge variant={status[item.status]}>
                <span className="size-1.5 rounded-full bg-current" />
                {item.status}
              </Badge>
              <Badge variant="outline" className="text-muted-foreground">
                <LayoutDashboard />
                {item.area}
              </Badge>
            </div>
            <div className="space-y-1">
              <FrameTitle>{item.task}</FrameTitle>
              <p className="text-xs leading-5 text-muted-foreground">{item.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs font-medium">
              <Participants names={item.team} />
              <span className="ms-auto flex items-center gap-1">
                <MessageSquare className="size-3.5 text-muted-foreground" />
                {item.comments}
                <span className="sr-only">{item.comments === 1 ? " comment" : " comments"}</span>
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="size-3.5 text-muted-foreground" />
                <span className="sr-only">Due </span>
                {item.due}
              </span>
            </div>
          </FramePanel>
        </CollapsibleContent>
      </Collapsible>
    </Frame>
  );
}

export default function ActivationHistory({ block }: { block: BlockMeta }) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto w-full max-w-[38rem] space-y-6 px-4 py-4 sm:py-12"
    >
      <HistoryHeading title="Activation Timeline" description="Track onboarding milestones." />
      <Timeline defaultValue={current + 1}>
        {milestones.map((item, index) => (
          <TimelineItem
            key={item.title}
            step={index + 1}
            aria-current={index === current ? "step" : undefined}
          >
            <TimelineHeader>
              <TimelineSeparator className="bg-border group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-2rem)] group-data-[orientation=vertical]/timeline:translate-y-7" />
              <TimelineIndicator className="flex size-6 items-center justify-center border-none bg-muted text-muted-foreground group-data-completed/timeline-item:bg-primary group-data-completed/timeline-item:text-primary-foreground group-data-[orientation=vertical]/timeline:-left-7">
                {item.status === "Complete" ? (
                  <Check className="size-3.5" />
                ) : item.status === "Pending" ? (
                  <Spinner className="size-3.5 motion-reduce:animate-none" />
                ) : (
                  <Circle className="size-3.5" />
                )}
              </TimelineIndicator>
              <TimelineTitle className="font-semibold">{item.title}</TimelineTitle>
              <span className="sr-only">{item.status}</span>
            </TimelineHeader>
            <TimelineContent className="mt-2">
              <MilestoneFrame item={item} />
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </section>
  );
}
