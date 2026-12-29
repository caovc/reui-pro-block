// ReUI's advanced Filters builder provides the nested editor, menus and keyboard handling.
import { useRef, type ReactNode } from "react";
import {
  Calendar,
  Clock,
  Columns3,
  Filter,
  Plus,
  Search,
  Settings2,
  Table2,
  Undo2,
  X,
} from "lucide-react";
import { Filters } from "@/components/reui/filters/filters";
import type { FilterField } from "@/components/reui/filters/filters-types";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { salesStages, selectOptions } from "./pipeline-record-model";
import { coreColumns, forecastColumns, accountList, reps, temps } from "./pipeline-workspace-data";
import { groupNames, moves } from "./pipeline-workspace-model";
import { toggle, type PipelineState, type View } from "./pipeline-manager";

const fields: FilterField[] = [
  { id: "title", label: "Deal", type: "text" },
  {
    id: "account",
    label: "Account",
    type: "select",
    options: selectOptions(accountList.map((item) => item[0])),
  },
  { id: "owner", label: "Owner", type: "select", options: selectOptions(reps) },
  { id: "stage", label: "Stage", type: "select", options: selectOptions(salesStages) },
  { id: "forecast", label: "Forecast", type: "select", options: selectOptions(moves) },
  { id: "priority", label: "Priority", type: "select", options: selectOptions(temps) },
  { id: "amount", label: "Amount", type: "number" },
  { id: "confidence", label: "Confidence", type: "number" },
];
const viewIcons = { Table: Table2, Board: Columns3, Calendar, Timeline: Clock };
const mainViews: View[] = ["Table", "Board", "Calendar", "Timeline"];
const callViews: View[] = ["Board", "Table"];

export function PipelineActions({
  state: { forecast, fallback, add, undo, canUndo },
}: {
  state: PipelineState;
}) {
  return (
    <div className="ms-auto flex shrink-0 items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        className="h-8 max-sm:w-8 max-sm:p-0"
        aria-label="Undo"
        disabled={!canUndo}
        onClick={undo}
      >
        <Undo2 />
        {!forecast && <span className="max-sm:hidden">Undo</span>}
      </Button>
      <Button
        ref={fallback}
        aria-label="New deal"
        size="sm"
        className="h-8 max-sm:w-9 max-sm:p-0"
        onClick={(e) => add(e.currentTarget)}
      >
        <Plus />
        <span className="max-sm:hidden">New deal</span>
      </Button>
    </div>
  );
}

function Display({ state }: { state: PipelineState }) {
  const board = state.view === "Board";
  const table = state.view === "Table";
  const columns = state.forecast ? forecastColumns : coreColumns;
  const group = board ? state.groupBoard : state.groupTable;
  const totals = board ? "Lane totals" : "Group totals";
  const layout = (
    <div className="space-y-3">
      {state.view !== "Calendar" && (
        <label className="flex items-center justify-between gap-2">
          Group by
          <FinanceSelect
            value={group}
            options={selectOptions(groupNames)}
            label="Group by"
            onChange={(next) => {
              if (board) {
                state.setBoard(next);
                state.collapse([]);
              } else {
                state.setTable(next);
                state.expand([]);
              }
            }}
          />
        </label>
      )}
      <label className="flex items-center justify-between gap-2">
        Color by
        <FinanceSelect
          label="Color by"
          value={state.color}
          options={selectOptions(["Stage", "Priority", "None"] as const)}
          onChange={state.setColor}
        />
      </label>
      {board && <h4 className="border-t pt-3 font-medium">Board</h4>}
      {(board || table || state.view === "Timeline") && (
        <label className="flex items-center justify-between gap-2">
          {totals}
          <Switch aria-label={totals} checked={state.totals} onCheckedChange={state.setTotals} />
        </label>
      )}
    </div>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="h-8 max-lg:w-8 max-lg:p-0"
          aria-label="Display"
        >
          <Settings2 />
          <span className="max-lg:hidden">Display</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Display"
        align="end"
        className="reui-reference w-64 max-w-[calc(100vw-1rem)] space-y-3 p-3 text-sm"
      >
        {table ? (
          <Tabs defaultValue="layout" className="gap-3">
            <TabsList className="w-full">
              <TabsTrigger value="layout">Layout</TabsTrigger>
              <TabsTrigger value="columns">Columns</TabsTrigger>
            </TabsList>
            <TabsContent value="layout">{layout}</TabsContent>
            <TabsContent value="columns" className="space-y-3">
              {columns.map((name) => (
                <label key={name} className="flex items-center justify-between gap-2">
                  {name}
                  <Switch
                    aria-label={name}
                    disabled={name === "Deal"}
                    checked={!state.hidden.includes(name)}
                    onCheckedChange={() => state.hide(toggle(state.hidden, name))}
                  />
                </label>
              ))}
              <Button
                size="sm"
                variant="ghost"
                disabled={!state.hidden.length}
                onClick={() => state.hide([])}
              >
                Reset columns
              </Button>
            </TabsContent>
          </Tabs>
        ) : (
          <>
            <h3 className="font-medium">Layout</h3>
            {layout}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

function ViewTabs({ state }: { state: PipelineState }) {
  return (
    <TabsList
      aria-label="Workspace view"
      variant={state.forecast ? "default" : "line"}
      className={cn("shrink-0", !state.forecast && "h-10 gap-1 px-0")}
    >
      {(state.forecast ? callViews : mainViews).map((view) => {
        const Icon = viewIcons[view];
        return (
          <TabsTrigger
            value={view}
            key={view}
            aria-label={view}
            className={cn("max-lg:w-8 max-lg:px-1", !state.forecast && "lg:px-2.5")}
          >
            <Icon />
            <span className="max-lg:hidden">{view}</span>
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
}

export function PipelineViews({
  state,
  owners,
  hygiene,
  children,
}: {
  state: PipelineState;
  owners?: ReactNode;
  hygiene?: ReactNode;
  children: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const filtered = state.query.rules.length > 0;
  const forecast = state.forecast;
  return (
    <Tabs
      className="min-w-0 gap-0"
      value={state.view}
      onValueChange={(v) => {
        const view = (forecast ? callViews : mainViews).find((name) => name === v);
        if (view) state.setView(view);
      }}
    >
      <div
        className={cn(
          "flex min-w-0 flex-wrap items-center gap-x-2 border-b px-3 sm:px-4",
          forecast ? "gap-y-2.5 py-2.5" : "gap-y-1 pb-2 sm:pb-1",
        )}
      >
        {forecast ? owners : <ViewTabs state={state} />}
        {hygiene}
        <div
          className={cn(
            "order-last flex min-w-0 basis-full gap-2 max-sm:border-t max-sm:pt-2",
            forecast
              ? "min-[1390px]:order-none min-[1390px]:ms-auto min-[1390px]:basis-56"
              : "md:order-none md:ms-auto md:basis-56",
          )}
        >
          <InputGroup className="h-8 min-w-0 flex-1">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              ref={input}
              placeholder="Search deals"
              aria-label="Search deals"
              value={state.text}
              onChange={(e) => {
                state.search(e.target.value);
                state.select([]);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  state.search("");
                  state.select([]);
                }
              }}
            />
            {state.text && (
              <InputGroupAddon align="inline-end">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Clear search"
                  onClick={() => {
                    state.search("");
                    state.select([]);
                    input.current?.focus();
                  }}
                >
                  <X />
                </Button>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>
        <div
          className={cn(
            "flex shrink-0 items-center gap-2",
            forecast ? "ms-auto min-[1390px]:ms-0" : "ms-auto md:ms-0",
          )}
        >
          <Filters
            variant="advanced"
            fields={fields}
            advancedAlign="end"
            query={state.query}
            onQueryChange={(q) => {
              state.setQuery(q);
              state.select([]);
            }}
            trigger={
              <Button
                size="sm"
                variant={filtered ? "secondary" : "outline"}
                aria-label="Filter"
                className="relative h-8 max-lg:w-8 max-lg:p-0"
              >
                <Filter />
                <span className="max-lg:hidden">Filter</span>
                {filtered && (
                  <span className="absolute end-0.5 top-0.5 size-1.5 rounded-full bg-blue-500" />
                )}
              </Button>
            }
          />
          <Display state={state} />
          {forecast && (
            <>
              <span role="separator" className="h-5 border-s" />
              <ViewTabs state={state} />
            </>
          )}
        </div>
      </div>
      {state.rows.length ? (
        children
      ) : (
        <TabsContent
          value={state.view}
          className="flex flex-col items-center gap-3 px-3 py-16 text-center"
        >
          <Search className="size-5 text-muted-foreground" />
          <h2 className="font-semibold">No matching deals</h2>
          <Button variant="outline" size="sm" onClick={state.reset}>
            Clear filters
          </Button>
        </TabsContent>
      )}
    </Tabs>
  );
}
