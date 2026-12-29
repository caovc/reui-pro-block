// ReUI Gantt, tree columns, native bar moves and scale navigation over the shared pipeline.
import { useState } from "react";
import { Check, Ellipsis, Lock, Plus } from "lucide-react";
import { Gantt, type GanttColumn } from "@/components/reui/gantt/gantt";
import {
  GanttNav,
  GanttNavNext,
  GanttNavPrev,
  GanttScaleSwitcher,
  GanttTitle,
} from "@/components/reui/gantt/gantt-nav";
import type { GanttResource, GanttScale } from "@/components/reui/gantt/gantt-types";
import { GanttView } from "@/components/reui/gantt/gantt-view";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { invoiceDate } from "./grid-advanced-invoice-manager-model";
import { toggle, type PipelineState } from "./pipeline-manager";
import { barFor, eventTone, instant, moveBar } from "./pipeline-schedule-model";
import { anchor, type Opportunity } from "./pipeline-workspace-data";
import { RowMenu } from "./pipeline-workspace-grid";
import { abbreviated, pipelineSummary, splitDeals } from "./pipeline-workspace-model";

const labels = { labels: { resources: "Deal" } };
function ResourceName({ row, state }: { row: Opportunity; state: PipelineState }) {
  return (
    <button
      type="button"
      className="flex min-w-0 items-center gap-1.5 text-left hover:underline"
      aria-label={"Open " + row.title}
      onClick={(e) => state.open("view", row, e.currentTarget)}
    >
      {state.color !== "None" && (
        <span
          style={{ backgroundColor: eventTone(row, state.color) }}
          className="size-2 shrink-0 rounded-full"
        />
      )}
      <span className="min-w-0 truncate">{row.title}</span>
      {row.locked && (
        <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Locked by finance" />
      )}
    </button>
  );
}
export function PipelineTimeline({ state }: { state: PipelineState }) {
  const compact = useIsMobile(900);
  const [date, change] = useState(() => instant("2026-06-26"));
  const [scale, setScale] = useState<GanttScale>("quarter");
  const [hidden, hide] = useState<string[]>([]);
  const group = state.groupTable;
  const groups = splitDeals(state.rows, group);
  const records = new Map(state.rows.map((row) => [row.id, row]));
  const summaries = new Map(
    Object.entries(groups).map(([name, rows]) => [name, pipelineSummary(rows)]),
  );
  const resources: GanttResource[] = Object.entries(groups).flatMap(([name, rows]) => {
    const children = rows
      .toSorted((a, b) => a.close.localeCompare(b.close))
      .map((row) => ({ id: row.id, title: row.title }));
    return group === "None" ? children : [{ id: name, title: name, children }];
  });
  const events = state.rows.map((row) => barFor(row, state.color));
  const names = resources.filter((row) => row.children).map((row) => row.id);
  const folded = names.filter((name) => !state.expanded.includes(name));
  const allColumns: GanttColumn[] = [
    {
      id: "Amount",
      width: 76,
      align: "end",
      render: ({ resource }) => {
        const amount =
          records.get(resource.id)?.amount ??
          (state.totals ? summaries.get(resource.id)?.amount : undefined);
        return amount === undefined ? null : (
          <span className="tabular-nums">{abbreviated(amount)}</span>
        );
      },
    },
    {
      id: "Close",
      width: 68,
      render: ({ resource }) => {
        const row = records.get(resource.id);
        const when =
          row?.close ?? (state.totals ? summaries.get(resource.id)?.earliest : undefined);
        return when ? (
          <span className={cn(when < anchor && !row?.locked && "text-destructive")}>
            {invoiceDate(when)}
          </span>
        ) : null;
      },
    },
    { id: "Owner", width: 112, render: ({ resource }) => records.get(resource.id)?.owner },
    {
      id: "Confidence",
      width: 90,
      align: "end",
      render: ({ resource }) => {
        const percent =
          records.get(resource.id)?.confidence ??
          (state.totals ? summaries.get(resource.id)?.confidence : undefined);
        return percent !== undefined ? percent + "%" : null;
      },
    },
  ];
  const [additional, setAdditional] = useState<string[]>([]);
  const visible = (id: string) =>
    id === "Amount" || id === "Close" ? !hidden.includes(id) : additional.includes(id);
  const columns = allColumns.filter((c) => visible(c.id));
  columns.push({
    id: "actions",
    width: 44,
    title: "",
    render: ({ resource }) => {
      const row = records.get(resource.id);
      if (row) return <RowMenu row={row} state={state} />;
      return (
        <MetricMenu
          label={"Actions for " + resource.title}
          triggerIcon={Ellipsis}
          items={[
            {
              name: "New deal",
              icon: Plus,
              dialog: true,
              run: (trigger) => state.add(trigger, group, resource.id),
            },
            {
              name: state.expanded.includes(resource.id) ? "Collapse group" : "Expand group",
              run: () => state.expand(toggle(state.expanded, resource.id)),
            },
          ]}
        />
      );
    },
  });
  const menu = (
    <MetricMenu
      label="Add or remove columns"
      triggerIcon={Plus}
      heading="Visible columns"
      items={allColumns.map(({ id }) => ({
        name: id,
        icon: visible(id) ? Check : undefined,
        run: () => {
          if (id === "Amount" || id === "Close") hide(toggle(hidden, id));
          else setAdditional(toggle(additional, id));
        },
      }))}
    />
  );
  return (
    <Gantt<Opportunity>
      className="h-[clamp(32rem,calc(100dvh-11rem),65rem)] min-w-0 sm:h-[68rem]"
      resources={resources}
      events={events}
      i18n={labels}
      date={date}
      scale={scale}
      timeZone="UTC"
      initialCenter="anchor"
      infiniteScroll={false}
      weekStartsOn={0}
      snapDuration={1440}
      wheelZoom={false}
      nowIndicator={false}
      offDays={false}
      barLabel="inside"
      timelineLines="both"
      parentScheduling={false}
      summaryBars={false}
      rowCheckboxes={false}
      rowAlign="center"
      scrollbars="native"
      columns={columns}
      columnsMenu={menu}
      treePanel={
        compact
          ? { width: 156, nameColumnWidth: 148, minWidth: 120, maxWidth: 240 }
          : { width: 456, nameColumnWidth: 224, minWidth: 192, maxWidth: 720 }
      }
      collapsedGroups={folded}
      onCollapsedGroupsChange={(next) => state.expand(names.filter((name) => !next.includes(name)))}
      metrics={{ minRowHeight: 2.75, laneHeight: 1.75, unitWidths: { quarter: 4.5 } }}
      defaultInteractions={{ drag: true, resize: true, selectSlot: false }}
      onDateChange={change}
      onScaleChange={setScale}
      renderResourceLabel={({ resource }) => {
        const row = records.get(resource.id);
        return row ? (
          <ResourceName state={state} row={row} />
        ) : (
          <span className="truncate font-medium">
            {resource.title}
            {state.totals && (
              <span className="ms-1.5 text-muted-foreground">
                {summaries.get(resource.id)?.open} open
              </span>
            )}
          </span>
        );
      }}
      renderEvent={({ occurrence }) => {
        const row = occurrence.event.data!;
        return (
          <span className="flex min-w-0 flex-1 items-center gap-2 text-xs">
            <span className="truncate font-medium">{row.title}</span>
            <span className="ms-auto shrink-0 truncate opacity-75 max-sm:hidden">
              {row.confidence}% · {abbreviated(row.amount)} · {invoiceDate(row.close)}
            </span>
          </span>
        );
      }}
      onEventClick={(occurrence, e) => {
        const row = occurrence.event.data;
        if (row) state.open("view", row, e.currentTarget as HTMLElement);
      }}
      canDropEvent={(update) =>
        !update.event.readOnly &&
        (!update.resourceId || update.resourceId === update.event.resourceId)
      }
      onEventUpdate={(update) => {
        const row = update.event.data;
        if (!row || (update.resourceId && update.resourceId !== row.id)) return false;
        const next = moveBar(row, update.start, update.end);
        if (next === row) return false;
        return state.apply([next], "Deal dates updated.");
      }}
    >
      <GanttNav className="flex-wrap gap-1 px-2 py-2 sm:px-4">
        <Button size="sm" variant="ghost" onClick={() => change(instant(anchor))}>
          Today
        </Button>
        <GanttScaleSwitcher scales={["week", "month", "quarter", "year"]} />
        <GanttNavPrev />
        <GanttNavNext />
        <GanttTitle className="min-w-0 truncate" />
      </GanttNav>
      <GanttView />
    </Gantt>
  );
}
