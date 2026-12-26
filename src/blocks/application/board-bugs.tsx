import { CalendarDays, Share2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { CodeBlockCopyButton } from "@/components/reui/code-block/code-block";
import { ProgressCircle } from "@/components/reui/progress-circle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import { palette, type BoardDefinition } from "./board-definition";
import { choice, field, ownerField, quantity, team, type Tone } from "./board-model";
import { BoardShell } from "./board-shell";
import { Person, Signal, type TileProps } from "./board-ui";

const signalTones: Record<string, Tone> = {
  Queued: "slate",
  "At risk": "amber",
  Blocked: "rose",
  "On track": "green",
  Verified: "blue",
};

function issue(
  title: string,
  area: string,
  priority: string,
  signal: string,
  owner: number,
  due: string,
  rate: number | null,
) {
  return {
    title,
    area,
    priority,
    signal,
    owner: team[owner],
    due,
    rate: rate === null ? "" : String(rate),
  };
}

const definition: BoardDefinition = {
  layout: "bugs",
  title: "Issue Tracking",
  description: "Track ownership, severity, and release risk.",
  create: "New task",
  noun: "task",
  prefix: "BUG",
  titleLabel: "Issue title",
  facet: "priority",
  fields: [
    field("area", "Area", "App"),
    choice("priority", "Priority", ["P1", "P0", "P2", "P3"]),
    choice("signal", "Signal", Object.keys(signalTones)),
    ownerField,
    field("due", "Due", "Today"),
    { ...quantity("rate", "Completion (%)", 0, 100), optional: true },
  ],
  stages: [
    {
      name: "1. Open",
      tone: "slate",
      cards: [
        issue("Workspace switcher forgets pinned views", "Views", "P1", "Queued", 0, "Today", 14),
        issue("Form preview repeats the confirmation step", "Forms", "P2", "At risk", 1, "Fri", 25),
      ],
    },
    {
      name: "2. Triage",
      tone: "amber",
      cards: [
        issue("Login link opens a blank workspace", "Auth", "P0", "Blocked", 2, "Today", 9),
        issue("Invoice totals ignore a partial credit", "API", "P1", "At risk", 3, "Thu", 43),
        issue("Import report hides malformed date rows", "Import", "P1", "At risk", 4, "Fri", 32),
      ],
    },
    {
      name: "3. In Progress",
      tone: "ink",
      cards: [
        issue("Zoomed toolbar clips the save label", "UI", "P2", "On track", 5, "Mon", 59),
        issue("Menu focus skips collapsed sections", "Nav", "P2", "On track", 6, "Wed", 68),
      ],
    },
    {
      name: "4. Need Info",
      tone: "rose",
      cards: [
        issue(
          "Opening a draft on mobile exits the editor",
          "Mobile",
          "P0",
          "Blocked",
          7,
          "Waiting",
          null,
        ),
        issue(
          "Archived exports contain broken preview links",
          "Export",
          "P1",
          "At risk",
          1,
          "Tue",
          34,
        ),
        issue(
          "Comma decimals shift imported quantities",
          "CSV",
          "P1",
          "Blocked",
          2,
          "Waiting",
          null,
        ),
      ],
    },
    {
      name: "5. Testing",
      tone: "violet",
      cards: [
        issue("Changing locale clears saved filters", "Data", "P2", "On track", 3, "Thu", 86),
        issue("Returning to the list loses scroll position", "UI", "P3", "On track", 4, "Fri", 91),
      ],
    },
    {
      name: "6. Done",
      tone: "green",
      cards: [
        issue("Opened notifications appear unread", "Inbox", "P3", "Verified", 5, "Done", 100),
        issue("Project names wrap over their action menus", "UI", "P2", "Verified", 6, "Done", 100),
      ],
    },
  ],
};

function Issue({ item, stage }: TileProps) {
  const value = Number(item.rate);
  const tone = value < 35 ? "rose" : value < 75 ? "amber" : "green";
  return (
    <Card size="sm" className="gap-3 px-3">
      <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        <Badge
          variant={
            item.signal === "Blocked"
              ? "destructive-light"
              : item.signal === "At risk"
                ? "warning-light"
                : "secondary"
          }
          className="min-w-0 shrink truncate"
        >
          <span className="truncate">{item.area}</span>
        </Badge>
        <span className="shrink-0">{item.id}</span>
        <span>{item.priority}</span>
        <div className="ml-auto">
          <Signal label={item.signal} tone={signalTones[item.signal]} />
        </div>
      </div>
      <h3
        className={cn(
          "line-clamp-2 min-h-10 font-medium wrap-anywhere",
          stage.name === "6. Done" && "line-through",
        )}
      >
        {item.title}
      </h3>
      <div className="mt-2 flex items-center gap-2 text-xs">
        <Person name={item.owner} compact className="text-muted-foreground" />
        <Badge variant="outline" className="max-w-23">
          <CalendarDays />
          <span className="truncate">{item.due}</span>
        </Badge>
        {item.rate ? (
          <>
            <ProgressCircle
              size={17}
              strokeWidth={2}
              value={value}
              indicatorClassName={palette[tone].ink}
              aria-label={item.title + " progress"}
              role="progressbar"
              aria-valuenow={value}
            />
            <span>{value}%</span>
          </>
        ) : (
          <Badge variant="outline" radius="full">
            –
          </Badge>
        )}
      </div>
    </Card>
  );
}

function ShareBoard() {
  const [link, setLink] = useState("");
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setLink(window.location.href);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Share2 />
          Share
        </Button>
      </DialogTrigger>
      <DialogSurface
        id={101}
        title="Share issue board"
        description="The link opens the demo board. Local edits stay on this page."
        className="[&_.refined-dialog-header]:p-4 [&_.refined-dialog-body]:px-4 [&_.refined-dialog-footer]:p-4"
        footer={
          <DialogClose asChild>
            <Button type="button">Done</Button>
          </DialogClose>
        }
      >
        <div className="flex min-w-0 items-center gap-2">
          <Input
            aria-label="Board link"
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
          />
          <CodeBlockCopyButton
            position="inline"
            value={link}
            labels={{ copy: "Copy board link" }}
          />
        </div>
      </DialogSurface>
    </Dialog>
  );
}

export default function BugTriage({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={Issue} tools={ShareBoard} />;
}
