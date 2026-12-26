import {
  Activity,
  ArrowDownUp,
  Briefcase,
  CalendarDays,
  Clock,
  Coffee,
  Layers,
  Moon,
  Plus,
  Settings,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Choice } from "../data/grid-advanced-shared";
import { scopes, intervals, periods, type CallFilters } from "./dash-voice-model";

const groups = [
  {
    id: "hours",
    title: "Hours",
    items: [
      ["All Hours", Clock],
      ["Business Hours", Sun],
      ["After Hours", Moon],
    ],
  },
  {
    id: "days",
    title: "Days",
    items: [
      ["All Days", CalendarDays],
      ["Weekdays", Briefcase],
      ["Weekends", Coffee],
    ],
  },
] as const;
const settings = [
  ["extent", "Min and Max", ArrowDownUp],
  ["fill", "Area Fill", Layers],
  ["smooth", "Smooth Line", Activity],
] as const;
export type VoiceSettings = Record<(typeof settings)[number][0], boolean>;

export function VoiceToolbar({
  filters,
  change,
  config,
  toggle,
  onAdd,
}: {
  filters: CallFilters;
  change: (patch: Partial<CallFilters>) => void;
  config: VoiceSettings;
  toggle: (key: keyof VoiceSettings) => void;
  onAdd: (trigger: HTMLElement) => void;
}) {
  const selected = groups.filter(({ id, items }) => filters[id] !== items[0][0]).length;
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
      <div className="grid min-w-0 grid-cols-[repeat(2,minmax(0,10rem))] gap-2.5 md:flex md:flex-wrap">
        <div className="relative min-w-0">
          <CalendarDays
            aria-hidden
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2"
          />
          <Choice
            label="Date range"
            options={periods}
            value={filters.period}
            onChange={(period) => change({ period })}
            className="w-full min-w-0 pl-8 md:w-40 max-[350px]:px-1.5 max-[350px]:pl-7 max-[350px]:text-xs"
          />
        </div>
        <Choice
          label="Aggregation interval"
          options={intervals}
          value={filters.interval}
          onChange={(interval) => change({ interval })}
          className="w-full min-w-0 md:w-40"
        />
        <Choice
          label="Agent scope"
          options={scopes}
          value={filters.scope}
          onChange={(scope) => change({ scope })}
          className="w-full min-w-0 md:w-40 [&_[data-slot=select-value]]:truncate"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="w-fit max-w-full max-[380px]:w-full max-[380px]:gap-1 max-[380px]:px-1.5!"
            >
              <Plus />
              Add Filter{selected > 0 && <span>{selected}</span>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="reui-reference min-w-44">
            {groups.map(({ id, title, items }, index) => (
              <DropdownMenuGroup key={id}>
                {index > 0 && <DropdownMenuSeparator />}
                <DropdownMenuLabel>{title}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={filters[id]}
                  onValueChange={(next) => change({ [id]: next })}
                >
                  {items.map(([label, Icon]) => (
                    <DropdownMenuRadioItem key={label} value={label}>
                      <Icon />
                      {label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex items-center gap-2.5">
        <Button onClick={(event) => onAdd(event.currentTarget)}>
          <Plus />
          Add
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Settings />
              Configure
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="reui-reference min-w-40">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Chart</DropdownMenuLabel>
              {settings.map(([key, label, Icon]) => (
                <DropdownMenuCheckboxItem
                  key={key}
                  checked={config[key]}
                  onCheckedChange={() => toggle(key)}
                >
                  <Icon />
                  {label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
