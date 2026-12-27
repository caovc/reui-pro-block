// Adapted from the free ReUI c-tree-3 and c-calendar-25 examples, MIT (c) Keenthemes.
import { hotkeysCoreFeature, syncDataLoaderFeature } from "@headless-tree/core";
import { useTree } from "@headless-tree/react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { CalendarDays, FileDown } from "lucide-react";
import { Tree, TreeItem, TreeItemLabel } from "@/components/reui/tree";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { DashboardDialog } from "../application/dash-shared";
import { downloadContent } from "../application/navbar-variants/toolbars/download";
import {
  exportFormats,
  meterGroups,
  usageReport,
  type MeterScope,
  type UsageEvent,
  type ExportFormat,
} from "./meter-usage-model";
import type { ReportRange } from "../application/dash-shared-range-model";

type MeterNode = { name: string; children?: string[]; scope?: MeterScope };
const nodes: Record<string, MeterNode> = {
  root: { name: "Usage", children: ["Meters"] },
  Meters: { name: "Meters", children: ["All Meters", ...Object.keys(meterGroups)] },
  "All Meters": { name: "All Meters", scope: "All Meters" },
};
for (const [group, meters] of Object.entries(meterGroups)) {
  nodes[group] = { name: group, children: [...meters] };
  for (const name of meters) nodes[name] = { name, scope: name };
}

export function MeterTree({
  value,
  change,
}: {
  value: MeterScope;
  change: (value: MeterScope) => void;
}) {
  const tree = useTree<MeterNode>({
    rootItemId: "root",
    initialState: {
      focusedItem: "All Meters",
      expandedItems: ["Meters", ...Object.keys(meterGroups)],
    },
    getItemName: (item) => item.getItemData().name,
    isItemFolder: (item) => !!item.getItemData().children,
    onPrimaryAction: (item) => {
      const scope = item.getItemData().scope;
      if (scope) change(scope);
    },
    dataLoader: { getItem: (id) => nodes[id], getChildren: (id) => nodes[id].children ?? [] },
    features: [syncDataLoaderFeature, hotkeysCoreFeature],
  });

  return (
    <Tree tree={tree} indent={20} aria-label="Meter scope" className="p-2">
      {tree.getItems().map((item) => {
        const { name, scope } = item.getItemData();
        const selected = scope === value;
        return (
          <TreeItem item={item} key={name} asChild>
            <div
              aria-selected={selected}
              onFocus={() => item.setFocused()}
              onKeyDown={(event) => {
                if (event.key !== " " && event.key !== "Enter") return;
                event.preventDefault();
                event.stopPropagation();
                if (event.repeat) return;
                if (scope) change(scope);
                else if (item.isExpanded()) item.collapse();
                else item.expand();
              }}
            >
              <TreeItemLabel
                className={cn(
                  "min-h-8 cursor-pointer",
                  !scope && "text-muted-foreground",
                  selected && "bg-muted font-medium",
                )}
              >
                {name}
              </TreeItemLabel>
            </div>
          </TreeItem>
        );
      })}
    </Tree>
  );
}

export function UsagePeriod({
  value,
  change,
}: {
  value: ReportRange;
  change: (value: ReportRange) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(value);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label="Select usage period"
          className="font-normal"
        >
          <CalendarDays className="text-muted-foreground" />
          {format(value.from, "MMM d")} to {format(value.to, "MMM d")}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="reui-reference w-auto max-w-[calc(100vw-1rem)] p-0"
        collisionPadding={8}
      >
        <Card className="gap-0 p-0">
          <CardContent className="p-0">
            <Calendar
              mode="range"
              defaultMonth={draft.from}
              today={new Date(2026, 5, 12)}
              selected={draft}
              resetOnSelect
              onSelect={(next) => {
                if (!next?.from) return;
                if (next.to) {
                  change({ from: next.from, to: next.to });
                  setOpen(false);
                } else setDraft(next);
              }}
            />
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}

export function ExportEvents({
  events,
  label,
  returnTo,
  close,
}: {
  events: UsageEvent[];
  label: string;
  returnTo: HTMLElement | null;
  close: () => void;
}) {
  const [format, setFormat] = useState<ExportFormat>("CSV");
  return (
    <DashboardDialog
      title="Export usage events"
      description={label + " · " + events.length + " events"}
      returnTo={returnTo}
      onClose={close}
    >
      <RadioGroup
        value={format}
        aria-label="File format"
        onValueChange={(value) => {
          const next = exportFormats.find((item) => item === value);
          if (next) setFormat(next);
        }}
      >
        {exportFormats.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 has-checked:border-primary"
          >
            <RadioGroupItem value={option} aria-label={option} />
            {option}
            <span className="ms-auto text-xs text-muted-foreground">
              {option === "Excel" ? ".xlsx" : "." + option.toLowerCase()}
            </span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button
          disabled={!events.length}
          onClick={() => {
            const { name, blob } = usageReport(format, events, label);
            downloadContent(name, blob);
            close();
          }}
        >
          <FileDown /> Export {format}
        </Button>
      </div>
    </DashboardDialog>
  );
}
