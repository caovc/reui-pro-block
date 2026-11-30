import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Columns3,
  Copy,
  Download,
  Ellipsis,
  GripVertical,
  LayoutList,
  LockKeyhole,
  Plus,
  Search,
  SlidersHorizontal,
  Table2,
  Target,
  Trash2,
  Undo2,
  UnlockKeyhole,
} from "lucide-react";
// Actual free ReUI DataGrid, Kanban, Event Calendar, Gantt, Filters, and NumberField.
// The local promotion records and their projections are specific to this template.
import { Frame, FrameDescription, FrameHeader, FrameTitle } from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import {
  Filters,
  createFilterQuery,
  countFilterRules,
  type FilterField,
} from "@/components/reui/filters/filters";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanItem,
  KanbanItemHandle,
} from "@/components/reui/kanban";
import {
  EventCalendar,
  useEventCalendarView,
} from "@/components/reui/event-calendar/event-calendar";
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content";
import {
  EventCalendarNav,
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarNavToday,
  EventCalendarTitle,
} from "@/components/reui/event-calendar/event-calendar-nav";
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types";
import { Gantt, type GanttColumn } from "@/components/reui/gantt/gantt";
import { GanttView } from "@/components/reui/gantt/gantt-view";
import { GanttNav } from "@/components/reui/gantt/gantt-nav";
import type { GanttEvent, GanttResource } from "@/components/reui/gantt/gantt-types";
import {
  DomainGridSurface,
  domainSelectionColumn,
  useDomainGrid,
  type DomainColumn,
  type ExpandedState,
} from "@/blocks/data/grid-advanced-model-grid";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useIsMobile } from "@/hooks/use-mobile";
import { downloadFile } from "@/lib/download";
import {
  initialMerchantPromotions,
  isMerchantPromotion,
  matchesPromoFilter,
  newMerchantPromotion,
  promoChance,
  promoColors,
  promoDate,
  promoDateKey,
  promoMechanics,
  promoIdleDays,
  promoIdleLimits,
  promoIsStalled,
  promoNeedsChase,
  promoOwners,
  promoStages,
  promoSuppliers,
  promoToday,
  shiftPromoDate,
  summarizePromos,
  type MerchantPromotion,
  type PromoStage,
} from "./merchant-promo-model";
import "./merchant-promo.css";

type View = "table" | "board" | "calendar" | "timeline";
type GroupBy = "supplier" | "stage" | "owner" | "none";
type Snapshot = { records: MerchantPromotion[]; locked: boolean };
type PromoRow =
  | { id: string; kind: "promo"; promo: MerchantPromotion }
  | {
      id: string;
      kind: "group";
      title: string;
      children: PromoRow[];
      promos: MerchantPromotion[];
    };
type CalendarData = { promoId: string; kind: "start" | "activity" };
type Editor = { kind: "create" | "edit" | "view"; promo: MerchantPromotion };
const storageKey = "bricklane.merchant.promotions.v1";
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const dayLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const fullDayLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const views = [
  { id: "table", label: "Table", icon: Table2 },
  { id: "board", label: "Board", icon: Columns3 },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "timeline", label: "Timeline", icon: Clock3 },
] as const;
const filterFields: FilterField[] = [
  { id: "title", label: "Promo", type: "text" },
  {
    id: "stage",
    label: "Stage",
    type: "select",
    options: promoStages.map((value) => ({ value, label: value })),
  },
  {
    id: "supplier",
    label: "Supplier",
    type: "select",
    options: promoSuppliers.map((supplier) => ({ value: supplier.id, label: supplier.name })),
  },
  {
    id: "owner",
    label: "Owner",
    type: "select",
    options: promoOwners.map((value) => ({ value, label: value })),
  },
  { id: "funding", label: "Funding", type: "number" },
  {
    id: "confidence",
    label: "Confidence",
    type: "select",
    options: ["Low", "Medium", "High"].map((value) => ({ value, label: value })),
  },
  {
    id: "mechanic",
    label: "Mechanic",
    type: "select",
    options: promoMechanics.map((value) => ({ value, label: value })),
  },
];

function readSnapshot(): Snapshot {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (
      saved?.version === 1 &&
      Array.isArray(saved.records) &&
      saved.records.every(isMerchantPromotion)
    ) {
      return { records: saved.records, locked: saved.locked === true };
    }
  } catch {
    /* Start with the original records if browser storage is unavailable. */
  }
  return { records: initialMerchantPromotions(), locked: false };
}
function supplierName(id: string) {
  return promoSuppliers.find((supplier) => supplier.id === id)?.name ?? id;
}
function supplierRelation(name: string) {
  return promoSuppliers.find((supplier) => supplier.name === name)?.relation;
}
function StageBadge({ stage }: { stage: PromoStage }) {
  return (
    <Badge
      variant="outline"
      size="sm"
      className="merchant-promo-stage"
      style={{ "--promo-stage-color": promoColors[stage] } as CSSProperties}
    >
      {stage}
    </Badge>
  );
}
function Owner({ name }: { name: string }) {
  return (
    <span className="merchant-promo-owner">
      <Avatar className="size-5">
        <AvatarFallback>{name === "Unassigned" ? "—" : name[0]}</AvatarFallback>
      </Avatar>
      <span>{name}</span>
    </span>
  );
}
function Choice({
  id,
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[] | readonly { value: string; label: string }[];
  disabled?: boolean;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label}>
        <SelectValue>
          {label.startsWith("Stage") && promoStages.includes(value as PromoStage) ? (
            <StageBadge stage={value as PromoStage} />
          ) : undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((option) => {
            const item = typeof option === "string" ? { value: option, label: option } : option;
            return (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            );
          })}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
function DateChoice({
  id,
  label,
  value,
  onChange,
  disabled = false,
  compact: isCompact = false,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant={isCompact ? "ghost" : "outline"}
          className={isCompact ? "merchant-promo-inline-date" : "merchant-promo-date"}
          disabled={disabled}
          aria-label={label}
        >
          {!isCompact && <CalendarDays data-icon="inline-start" />}
          {value ? (isCompact ? dayLabel : fullDayLabel).format(promoDate(value)) : "Choose date"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <CalendarSelect
          mode="single"
          timeZone="UTC"
          selected={value ? promoDate(value) : undefined}
          defaultMonth={value ? promoDate(value) : promoDate(promoToday)}
          onSelect={(date) => {
            if (date) {
              onChange(promoDateKey(date));
              setOpen(false);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
function CalendarViews() {
  const { view, setView } = useEventCalendarView();
  return (
    <ToggleGroup
      type="single"
      value={view}
      onValueChange={(value) => value && setView(value as "month" | "week" | "day" | "agenda")}
      className="merchant-promo-calendar-views"
      aria-label="Calendar view"
    >
      {["month", "week", "day", "agenda"].map((value) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={value[0].toUpperCase() + value.slice(1)}
        >
          {value[0].toUpperCase() + value.slice(1)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function MerchantPromo() {
  const mobile = useIsMobile();
  const [book, setBook] = useState(() => ({ ...readSnapshot(), history: [] as Snapshot[] }));
  const promos = book.records;
  const [view, setView] = useState<View>("table");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(createFilterQuery);
  const [groupBy, setGroupBy] = useState<GroupBy>("supplier");
  const [groupTotals, setGroupTotals] = useState(true);
  const [colorByStage, setColorByStage] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<ExpandedState>({
    "supplier-harborline": true,
    "supplier-mapleworks": true,
  });
  const [closedColumns, setClosedColumns] = useState<string[]>(["Approved", "Declined"]);
  const [boardDraft, setBoardDraft] = useState<Record<string, MerchantPromotion[]> | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleteIds, setDeleteIds] = useState<string[]>([]);
  const [lockOpen, setLockOpen] = useState(false);
  const [date, setDate] = useState(() => promoDate(promoToday));
  const searchRef = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | SVGElement | null>(null);
  const openingPanel = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ version: 1, records: book.records, locked: book.locked }),
      );
    } catch {
      /* The in-memory workflow remains available in restricted browser storage. */
    }
  }, [book.records, book.locked]);

  function change(update: (records: MerchantPromotion[]) => MerchantPromotion[], notice: string) {
    setBook((current) => ({
      ...current,
      records: update(current.records),
      history: [
        ...current.history.slice(-19),
        { records: current.records, locked: current.locked },
      ],
    }));
    setMessage(notice);
  }
  function patch(id: string, values: Partial<MerchantPromotion>, notice: string) {
    change(
      (records) =>
        records.map((promo) =>
          promo.id === id && !promo.locked
            ? { ...promo, ...values, lastActivityDate: promoToday }
            : promo,
        ),
      notice,
    );
  }
  function stagePromo(promo: MerchantPromotion, stage: PromoStage) {
    patch(promo.id, { stage, chance: promoChance[stage] }, `${promo.title}: ${stage}.`);
  }
  function remember(element?: EventTarget | null) {
    if (element instanceof HTMLElement || element instanceof SVGElement) opener.current = element;
  }
  function openEditor(
    promo: MerchantPromotion,
    kind: Editor["kind"],
    element?: EventTarget | null,
  ) {
    remember(element);
    openingPanel.current = !element;
    setError("");
    setEditor({ kind, promo: { ...promo } });
  }
  function create(element?: EventTarget | null, stage: PromoStage = "Brief", startDate?: string) {
    if (book.locked) return;
    const promo = newMerchantPromotion(promoSuppliers[0].id, stage);
    openEditor(
      startDate
        ? { ...promo, startDate, createdDate: startDate < promoToday ? startDate : promoToday }
        : promo,
      "create",
      element,
    );
  }
  function closeFocus(event: Event) {
    event.preventDefault();
    if (opener.current?.isConnected) {
      opener.current.focus();
      if (document.activeElement === opener.current) return;
    }
    searchRef.current?.focus();
  }
  function draft(values: Partial<MerchantPromotion>) {
    setEditor((current) =>
      current ? { ...current, promo: { ...current.promo, ...values } } : current,
    );
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!editor || editor.kind === "view" || editor.promo.locked) return;
    const promo = { ...editor.promo, title: editor.promo.title.trim() };
    if (!promo.title) {
      setError("Give this promotion a title.");
      return;
    }
    if (!Number.isSafeInteger(promo.fundingCents) || promo.fundingCents < 0) {
      setError("Enter a valid funding amount.");
      return;
    }
    if (
      !Number.isFinite(promoDate(promo.startDate).getTime()) ||
      promo.startDate < promo.createdDate
    ) {
      setError("The start date must be on or after this promotion was created.");
      return;
    }
    if (promo.nextStep && !promo.nextDate) {
      setError("Choose a date for the next step.");
      return;
    }
    if (editor.kind === "create") {
      promo.id = `promo-${crypto.randomUUID()}`;
      change(
        (records) => [...records, { ...promo, position: records.length }],
        `${promo.title} created.`,
      );
      setExpanded(true);
    } else {
      patch(promo.id, promo, `${promo.title} saved.`);
    }
    setEditor(null);
  }
  function duplicate(promo: MerchantPromotion) {
    if (book.locked) return;
    change(
      (records) => [
        ...records,
        {
          ...promo,
          id: `promo-${crypto.randomUUID()}`,
          title: `${promo.title} (copy)`,
          stage: "Brief",
          chance: promoChance.Brief,
          locked: false,
          lastActivityDate: promoToday,
          note: promo.locked ? "" : promo.note,
          position: records.length,
        },
      ],
      `${promo.title} duplicated.`,
    );
    setExpanded(true);
  }
  function undo() {
    setBook((current) => {
      const previous = current.history.at(-1);
      return previous ? { ...previous, history: current.history.slice(0, -1) } : current;
    });
    setSelected([]);
    setMessage("Last promotion change undone.");
  }
  function actions(promo: MerchantPromotion) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${promo.title}`}
            onPointerDownCapture={(event) => remember(event.currentTarget)}
            onFocusCapture={(event) => remember(event.currentTarget)}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            if (openingPanel.current) {
              event.preventDefault();
              openingPanel.current = false;
            }
          }}
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Promo</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => openEditor(promo, "view")}>
              View promo
            </DropdownMenuItem>
            <DropdownMenuItem disabled={promo.locked} onSelect={() => openEditor(promo, "edit")}>
              Edit promo
            </DropdownMenuItem>
            <DropdownMenuItem disabled={book.locked} onSelect={() => duplicate(promo)}>
              <Copy />
              Duplicate promo
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Outcome</DropdownMenuLabel>
            <DropdownMenuItem
              disabled={promo.locked}
              onSelect={() => stagePromo(promo, "Approved")}
            >
              <Check />
              Mark approved
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={promo.locked}
              onSelect={() => stagePromo(promo, "Declined")}
            >
              Mark declined
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={promo.locked || !promo.nextStep}
              onSelect={() =>
                patch(
                  promo.id,
                  { nextStep: "", nextDate: "" },
                  `${promo.title}: next step cleared.`,
                )
              }
            >
              Clear next step
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={promo.locked}
            onSelect={() => {
              openingPanel.current = true;
              setDeleteIds([promo.id]);
            }}
          >
            <Trash2 />
            Delete promo
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const visible = useMemo(
    () =>
      promos.filter((promo) => {
        const text =
          `${promo.title} ${supplierName(promo.supplierId)} ${promo.owner} ${promo.mechanic}`.toLowerCase();
        return (
          text.includes(search.toLowerCase().trim()) && matchesPromoFilter(promo, query) !== false
        );
      }),
    [promos, search, query],
  );
  const summary = summarizePromos(visible);
  const allSummary = summarizePromos(promos);
  const rows = useMemo<PromoRow[]>(() => {
    const flat = (promos: MerchantPromotion[]): PromoRow[] =>
      promos.map((promo) => ({ id: promo.id, kind: "promo", promo }));
    if (groupBy === "none") return flat(visible);
    const groups = new Map<string, { title: string; promos: MerchantPromotion[] }>();
    for (const promo of visible) {
      const key =
        groupBy === "supplier" ? promo.supplierId : groupBy === "stage" ? promo.stage : promo.owner;
      const group = groups.get(key) ?? {
        title: groupBy === "supplier" ? supplierName(key) : key,
        promos: [],
      };
      group.promos.push(promo);
      groups.set(key, group);
    }
    return [...groups].map(([key, group]) => ({
      id: `${groupBy}-${key}`,
      kind: "group",
      title: group.title,
      promos: group.promos,
      children: flat(group.promos),
    }));
  }, [visible, groupBy]);
  const columns: DomainColumn<PromoRow>[] = [
    domainSelectionColumn((row) => (row.kind === "promo" ? row.promo.title : row.title)),
    {
      id: "title",
      header: "Promo",
      accessorFn: (row) => (row.kind === "promo" ? row.promo.title : row.title),
      size: 342,
      enableHiding: false,
      cell: ({ row }) =>
        row.original.kind === "group" ? (
          <div className="merchant-promo-group-title">
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`${row.getIsExpanded() ? "Collapse" : "Expand"} ${row.original.title}`}
              onClick={() => row.toggleExpanded()}
            >
              {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
            </Button>
            <strong>{row.original.title}</strong>
            <span>{row.original.promos.length}</span>
            {groupBy === "supplier" && (
              <Badge variant="outline" size="sm">
                {supplierRelation(row.original.title)}
              </Badge>
            )}
          </div>
        ) : (
          <div className="merchant-promo-title-cell">
            <span
              className="merchant-promo-dot"
              style={{
                background: colorByStage
                  ? promoColors[row.original.promo.stage]
                  : "var(--muted-foreground)",
              }}
            />
            <Button
              variant="ghost"
              className="merchant-promo-title-button"
              onClick={(event) => {
                if (row.original.kind === "promo")
                  openEditor(row.original.promo, "view", event.currentTarget);
              }}
            >
              {row.original.promo.title}
            </Button>
            {row.original.promo.locked && <LockKeyhole aria-label="Locked by finance" />}
            {stalledBadge(row.original.promo)}
          </div>
        ),
    },
    {
      id: "stage",
      header: "Stage",
      accessorFn: (row) => (row.kind === "promo" ? row.promo.stage : ""),
      size: 132,
      cell: ({ row }) =>
        row.original.kind === "promo" && (
          <span className="merchant-promo-table-stage">
            <Choice
              label={`Stage for ${row.original.promo.title}`}
              value={row.original.promo.stage}
              disabled={row.original.promo.locked}
              onChange={(value) => {
                if (row.original.kind === "promo")
                  stagePromo(row.original.promo, value as PromoStage);
              }}
              options={promoStages}
            />
          </span>
        ),
    },
    {
      id: "funding",
      header: "Funding",
      accessorFn: (row) =>
        row.kind === "promo" ? row.promo.fundingCents : summarizePromos(row.promos).openCents,
      size: 140,
      cell: ({ row }) =>
        row.original.kind === "group"
          ? groupTotals && (
              <strong>
                {money.format(summarizePromos(row.original.promos).openCents / 100)}{" "}
                <span className="merchant-promo-muted">open</span>
              </strong>
            )
          : money.format(row.original.promo.fundingCents / 100),
      meta: { cellClassName: "merchant-promo-numeric" },
    },
    {
      id: "chance",
      header: "Confidence",
      accessorFn: (row) =>
        row.kind === "promo" ? row.promo.chance : summarizePromos(row.promos).chance,
      size: 116,
      cell: ({ row }) =>
        row.original.kind === "promo"
          ? `${row.original.promo.chance}%`
          : groupTotals && <strong>{summarizePromos(row.original.promos).chance}%</strong>,
      meta: { cellClassName: "merchant-promo-numeric" },
    },
    {
      id: "start",
      header: "Start date",
      accessorFn: (row) =>
        row.kind === "promo" ? row.promo.startDate : (summarizePromos(row.promos).nextStart ?? ""),
      size: 132,
      cell: ({ row }) =>
        row.original.kind === "group" ? (
          groupTotals && (
            <span>
              {summarizePromos(row.original.promos).nextStart
                ? dayLabel.format(promoDate(summarizePromos(row.original.promos).nextStart!))
                : "—"}
            </span>
          )
        ) : (
          <DateChoice
            compact
            label={`Start date for ${row.original.promo.title}`}
            value={row.original.promo.startDate}
            disabled={row.original.promo.locked || book.locked}
            onChange={(value) => {
              if (row.original.kind === "promo" && value >= row.original.promo.createdDate)
                patch(
                  row.original.promo.id,
                  { startDate: value },
                  `${row.original.promo.title}: start date updated.`,
                );
            }}
          />
        ),
    },
    {
      id: "owner",
      header: "Owner",
      accessorFn: (row) => (row.kind === "promo" ? row.promo.owner : ""),
      size: 160,
      cell: ({ row }) =>
        row.original.kind === "promo" ? (
          <Owner name={row.original.promo.owner} />
        ) : (
          groupTotals && <Owner name={row.original.promos[0]?.owner ?? "Unassigned"} />
        ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      size: 48,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => row.original.kind === "promo" && actions(row.original.promo),
    },
  ];
  const table = useDomainGrid({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    getSubRows: (row) => (row.kind === "group" ? row.children : undefined),
    expanded,
    onExpandedChange: setExpanded,
    selection: selected,
    onSelectionChange: setSelected,
    canSelect: (row) => row.kind === "promo" && !row.promo.locked,
  });
  const board = useMemo<Record<string, MerchantPromotion[]>>(
    () =>
      Object.fromEntries(
        promoStages.map((stage) => [
          stage,
          visible.filter((promo) => promo.stage === stage).sort((a, b) => a.position - b.position),
        ]),
      ),
    [visible],
  );
  const activeBoard = boardDraft ?? board;
  const calendarEvents = useMemo<CalendarEvent<CalendarData>[]>(
    () =>
      visible.flatMap((promo) => {
        const events: CalendarEvent<CalendarData>[] = [
          {
            id: `${promo.id}-start`,
            title: `Starts · ${promo.title}`,
            start: promoDate(promo.startDate),
            end: promoDate(shiftPromoDate(promo.startDate, 1)),
            allDay: true,
            color: promoColors[promo.stage],
            readOnly: promo.locked || book.locked,
            resizable: false,
            data: { promoId: promo.id, kind: "start" },
          },
        ];
        if (promo.nextStep && promo.nextDate) {
          const allDay = ["Task", "Email"].includes(promo.nextKind);
          const start = allDay
            ? promoDate(promo.nextDate)
            : new Date(`${promo.nextDate}T${promo.nextTime}:00Z`);
          events.push({
            id: `${promo.id}-activity`,
            title: `${promo.nextKind} · ${promo.nextStep}`,
            start,
            end: new Date(start.getTime() + (allDay ? 1440 : promo.nextMinutes) * 60_000),
            allDay,
            color: promoColors[promo.stage],
            readOnly: promo.locked || book.locked,
            data: { promoId: promo.id, kind: "activity" },
          });
        }
        return events;
      }),
    [visible, book.locked],
  );
  const resources = useMemo<GanttResource[]>(
    () =>
      promoSuppliers.flatMap((supplier) => {
        const records = visible.filter((promo) => promo.supplierId === supplier.id);
        return records.length
          ? [
              {
                id: `supplier-${supplier.id}`,
                title: supplier.name,
                children: records.map((promo) => ({
                  id: promo.id,
                  title: promo.title,
                  color: promoColors[promo.stage],
                })),
              },
            ]
          : [];
      }),
    [visible],
  );
  const timelineEvents = useMemo<GanttEvent<MerchantPromotion>[]>(
    () =>
      visible.map((promo) => ({
        id: promo.id,
        resourceId: promo.id,
        title: promo.title,
        start: promoDate(promo.createdDate),
        end: promoDate(shiftPromoDate(promo.startDate, 1)),
        allDay: true,
        progress: promo.chance,
        color: promoColors[promo.stage],
        readOnly: promo.locked || book.locked,
        data: promo,
      })),
    [visible, book.locked],
  );
  const timelineColumns: GanttColumn[] = [
    {
      id: "funding",
      title: "Funding",
      width: 96,
      align: "end",
      render: ({ resource }) => {
        const promo = promos.find((promo) => promo.id === resource.id);
        const value = promo
          ? promo.fundingCents
          : summarizePromos(
              visible.filter((promo) => `supplier-${promo.supplierId}` === resource.id),
            ).openCents;
        return compact.format(value / 100);
      },
    },
    {
      id: "start",
      title: "Start",
      width: 88,
      render: ({ resource }) => {
        const promo = promos.find((promo) => promo.id === resource.id);
        return promo ? dayLabel.format(promoDate(promo.startDate)) : null;
      },
    },
  ];
  function exportCsv() {
    const csv = [
      ["Promo", "Supplier", "Stage", "Funding USD", "Probability", "Start date", "Owner"],
      ...visible.map((promo) => [
        promo.title,
        supplierName(promo.supplierId),
        promo.stage,
        (promo.fundingCents / 100).toFixed(2),
        `${promo.chance}%`,
        promo.startDate,
        promo.owner,
      ]),
    ]
      .map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    downloadFile("merchant-promotions.csv", csv, "text/csv;charset=utf-8");
    setMessage(`${visible.length} promotions exported.`);
  }
  function stalledBadge(promo: MerchantPromotion) {
    if (!promoIsStalled(promo)) return null;
    const explanation = `No activity for ${promoIdleDays(promo)} days, this stage allows ${promoIdleLimits[promo.stage]}`;
    return (
      <Badge variant="destructive-light" size="sm" title={explanation}>
        Stalled<span className="sr-only">: {explanation}</span>
      </Badge>
    );
  }
  const chasePromos = promos.filter((promo) => !promo.locked && promoNeedsChase(promo));
  function chaseOverdue() {
    const ids = new Set(chasePromos.map((promo) => promo.id));
    if (!ids.size) return;
    change(
      (records) =>
        records.map((promo) =>
          ids.has(promo.id)
            ? {
                ...promo,
                nextStep: `Follow up: ${promo.title}`,
                nextDate: promoToday,
                nextKind: "Email",
                lastActivityDate: promoToday,
              }
            : promo,
        ),
      `${ids.size} local follow-up reminders scheduled for ${[...new Set(chasePromos.map((promo) => promo.owner))].join(", ")}.`,
    );
  }
  async function copyTable() {
    const text = [
      ["Promo", "Supplier", "Stage", "Funding USD", "Probability", "Start date", "Owner"],
      ...visible.map((promo) => [
        promo.title,
        supplierName(promo.supplierId),
        promo.stage,
        (promo.fundingCents / 100).toFixed(2),
        `${promo.chance}%`,
        promo.startDate,
        promo.owner,
      ]),
    ]
      .map((row) => row.map((value) => value.replace(/[\t\r\n]+/g, " ")).join("\t"))
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setMessage(`${visible.length} promotions copied as a table.`);
    } catch {
      setMessage("Clipboard unavailable. Export CSV to save this table.");
    }
  }
  function resetView() {
    setSearch("");
    setQuery(createFilterQuery());
    setSelected([]);
    setGroupBy("supplier");
    setGroupTotals(true);
    setColorByStage(true);
    setExpanded({ "supplier-harborline": true, "supplier-mapleworks": true });
    setClosedColumns(["Approved", "Declined"]);
    setView("table");
    setDate(promoDate(promoToday));
    table.resetColumnVisibility();
    table.resetSorting();
    setMessage("Promo view reset.");
  }
  const editable = !!editor && editor.kind !== "view" && !editor.promo.locked;
  const deleting = promos.filter((promo) => deleteIds.includes(promo.id));
  const footer = (
    <tr>
      {table.getVisibleLeafColumns().map((column) => (
        <td key={column.id}>
          {column.id === "title" ? (
            <strong>
              All promos <span className="merchant-promo-muted">{visible.length}</span>
            </strong>
          ) : column.id === "funding" ? (
            <strong>
              {compact.format(summary.openCents / 100)}{" "}
              <span className="merchant-promo-muted">open</span>
            </strong>
          ) : column.id === "chance" ? (
            <strong>{summary.chance}%</strong>
          ) : null}
        </td>
      ))}
    </tr>
  );

  return (
    <section className="merchant-promo" aria-label="Promo pipeline">
      <div className="merchant-promo-page-actions">
        <Button
          variant="outline"
          size="sm"
          onClick={(event) => {
            remember(event.currentTarget);
            setLockOpen(true);
          }}
        >
          {book.locked ? (
            <UnlockKeyhole data-icon="inline-start" />
          ) : (
            <LockKeyhole data-icon="inline-start" />
          )}
          {book.locked ? "Unlock Calendar" : "Lock Calendar"}
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Export promotions" onClick={exportCsv}>
          <Download />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon-sm" aria-label="More promo actions">
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuItem disabled={!chasePromos.length} onSelect={chaseOverdue}>
                <Clock3 />
                Chase Overdue
                <span className="merchant-promo-muted">{chasePromos.length} promos</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={exportCsv}>
                <Download />
                Export CSV
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={copyTable}>
                <Copy />
                Copy as Table
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={resetView}>Reset View</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <DomainGridSurface
        table={table}
        className="merchant-promo-grid"
        scrollArea="both"
        layout={{ dense: true, headerSticky: true }}
        footerContent={footer}
        renderFrame={(grid) => (
          <Frame className="merchant-promo-frame">
            <FrameHeader className="merchant-promo-heading">
              <div className="merchant-promo-heading-icon">
                <Target />
              </div>
              <div className="merchant-promo-heading-copy">
                <FrameTitle>
                  Promotions{" "}
                  {summary.overdue > 0 && (
                    <Badge variant="destructive-light" size="sm">
                      {summary.overdue} overdue
                    </Badge>
                  )}
                  {book.locked && (
                    <Badge variant="outline" size="sm">
                      Calendar locked
                    </Badge>
                  )}
                </FrameTitle>
                <FrameDescription>
                  {visible.length === promos.length
                    ? `${promos.length} promos`
                    : `${visible.length} of ${promos.length} promos`}
                  <span>
                    {" "}
                    · {compact.format(summary.openCents / 100)} open,{" "}
                    {compact.format(summary.weightedCents / 100)} weighted
                  </span>
                </FrameDescription>
              </div>
              <div className="merchant-promo-heading-actions">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!book.history.length}
                  onClick={undo}
                  aria-label="Undo promotion change"
                >
                  <Undo2 data-icon="inline-start" />
                  <span>Undo</span>
                </Button>
                <Button
                  size="sm"
                  disabled={book.locked}
                  onClick={(event) => create(event.currentTarget)}
                  aria-label="New promo"
                >
                  <Plus data-icon="inline-start" />
                  <span>New promo</span>
                </Button>
              </div>
            </FrameHeader>
            <Tabs
              value={view}
              onValueChange={(value) => {
                setBoardDraft(null);
                setView(value as View);
              }}
              className="merchant-promo-tabs"
            >
              <div className="merchant-promo-toolbar">
                <TabsList variant="line">
                  {views.map(({ id, label, icon: Icon }) => (
                    <TabsTrigger key={id} value={id} aria-label={label}>
                      <Icon data-icon="inline-start" />
                      <span>{label}</span>
                    </TabsTrigger>
                  ))}
                </TabsList>
                <InputGroup className="merchant-promo-search">
                  <InputGroupAddon>
                    <Search />
                  </InputGroupAddon>
                  <InputGroupInput
                    ref={searchRef}
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Search promos"
                    placeholder="Search promos"
                  />
                </InputGroup>
                <div className="merchant-promo-toolbar-actions">
                  <Filters
                    fields={filterFields}
                    query={query}
                    onQueryChange={setQuery}
                    variant="advanced"
                    advancedMode="popover"
                    trigger={
                      <Button variant="outline" size="sm" aria-label="Filter promotions">
                        <SlidersHorizontal data-icon="inline-start" />
                        <span>Filter</span>
                        {countFilterRules(query) > 0 && (
                          <Badge variant="secondary" size="sm">
                            {countFilterRules(query)}
                          </Badge>
                        )}
                      </Button>
                    }
                    menuClassName="max-w-[calc(100vw-16px)]"
                  />
                  <DataGridColumnVisibility
                    table={table}
                    trigger={
                      <Button variant="outline" size="sm" aria-label="Display promotions">
                        <LayoutList data-icon="inline-start" />
                        <span>Display</span>
                      </Button>
                    }
                  >
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Group by</DropdownMenuLabel>
                      <DropdownMenuRadioGroup
                        value={groupBy}
                        onValueChange={(value) => {
                          setGroupBy(value as GroupBy);
                          setExpanded(true);
                        }}
                      >
                        {[
                          ["supplier", "Supplier"],
                          ["stage", "Stage"],
                          ["owner", "Owner"],
                          ["none", "No grouping"],
                        ].map(([value, label]) => (
                          <DropdownMenuRadioItem key={value} value={value}>
                            {label}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuCheckboxItem
                      checked={groupTotals}
                      onCheckedChange={(value) => setGroupTotals(value === true)}
                      onSelect={(event) => event.preventDefault()}
                    >
                      Group totals
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={colorByStage}
                      onCheckedChange={(value) => setColorByStage(value === true)}
                      onSelect={(event) => event.preventDefault()}
                    >
                      Color by stage
                    </DropdownMenuCheckboxItem>
                  </DataGridColumnVisibility>
                </div>
              </div>
              {selected.length > 0 && (
                <div
                  className="merchant-promo-selection"
                  role="group"
                  aria-label="Selected promotions"
                >
                  <strong>{selected.length} selected</strong>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() =>
                      change(
                        (records) =>
                          records.map((promo) =>
                            selected.includes(promo.id) && !promo.locked
                              ? {
                                  ...promo,
                                  stage: "Approved",
                                  chance: 100,
                                  lastActivityDate: promoToday,
                                }
                              : promo,
                          ),
                        `${selected.length} promotions approved.`,
                      )
                    }
                  >
                    Mark approved
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={(event) => {
                      remember(event.currentTarget);
                      setDeleteIds(selected);
                    }}
                  >
                    Delete selected
                  </Button>
                  <Button variant="ghost" size="xs" onClick={() => setSelected([])}>
                    Clear selection
                  </Button>
                </div>
              )}
              <TabsContent value="table" hidden={view !== "table"} className="merchant-promo-panel">
                {grid}
              </TabsContent>
              <TabsContent value="board" hidden={view !== "board"} className="merchant-promo-panel">
                <Kanban
                  value={activeBoard}
                  getItemValue={(promo) => promo.id}
                  onValueChange={setBoardDraft}
                  restoreOnCancel
                  onDragCancel={() => setBoardDraft(null)}
                  onValueCommit={(next) => {
                    const positions = new Map<string, { stage: PromoStage; position: number }>();
                    for (const stage of promoStages)
                      next[stage].forEach((promo, position) =>
                        positions.set(promo.id, { stage, position }),
                      );
                    change(
                      (records) =>
                        records.map((promo) => {
                          const place = positions.get(promo.id);
                          return place && !promo.locked
                            ? {
                                ...promo,
                                ...place,
                                chance:
                                  place.stage === promo.stage
                                    ? promo.chance
                                    : promoChance[place.stage],
                                lastActivityDate:
                                  place.stage === promo.stage ? promo.lastActivityDate : promoToday,
                              }
                            : promo;
                        }),
                      "Promotion board updated.",
                    );
                    setBoardDraft(null);
                  }}
                >
                  <KanbanBoard className="merchant-promo-board">
                    {promoStages.map((stage) => {
                      const collapsed = closedColumns.includes(stage);
                      const total = summarizePromos(activeBoard[stage]);
                      return (
                        <KanbanColumn
                          key={stage}
                          value={stage}
                          className="merchant-promo-column"
                          data-collapsed={collapsed || undefined}
                        >
                          <header>
                            <span
                              className="merchant-promo-dot"
                              style={{ background: promoColors[stage] }}
                            />
                            <strong>{stage}</strong>
                            <span>{activeBoard[stage].length}</span>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`${collapsed ? "Expand" : "Collapse"} ${stage} column`}
                              onClick={() =>
                                setClosedColumns((current) =>
                                  collapsed
                                    ? current.filter((value) => value !== stage)
                                    : [...current, stage],
                                )
                              }
                            >
                              {collapsed ? <ChevronRight /> : <ChevronDown />}
                            </Button>
                          </header>
                          <p>
                            {compact.format(
                              (stage !== "Approved" && stage !== "Declined"
                                ? total.openCents
                                : activeBoard[stage].reduce(
                                    (sum, promo) => sum + promo.fundingCents,
                                    0,
                                  )) / 100,
                            )}
                            {!collapsed && (
                              <span> · {compact.format(total.weightedCents / 100)} weighted</span>
                            )}
                          </p>
                          <KanbanColumnContent
                            value={stage}
                            className="merchant-promo-cards"
                            hidden={collapsed}
                          >
                            {activeBoard[stage].map((promo) => (
                              <KanbanItem
                                key={promo.id}
                                value={promo.id}
                                disabled={promo.locked}
                                className="merchant-promo-card"
                              >
                                <div className="merchant-promo-card-title">
                                  <Button
                                    variant="ghost"
                                    className="merchant-promo-title-button"
                                    onClick={(event) =>
                                      openEditor(promo, "view", event.currentTarget)
                                    }
                                  >
                                    {promo.title}
                                  </Button>
                                  <KanbanItemHandle asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon-xs"
                                      disabled={promo.locked}
                                      aria-label={`Move ${promo.title}`}
                                    >
                                      <GripVertical />
                                    </Button>
                                  </KanbanItemHandle>
                                </div>
                                <small>{supplierName(promo.supplierId)}</small>
                                {stalledBadge(promo)}
                                <p
                                  className={
                                    promo.nextDate && promo.nextDate < promoToday && promo.nextStep
                                      ? "merchant-promo-overdue"
                                      : undefined
                                  }
                                >
                                  {promo.nextStep ? (
                                    <>
                                      <CalendarDays />
                                      <span>
                                        {dayLabel.format(promoDate(promo.nextDate))} ·{" "}
                                        {promo.nextStep}
                                      </span>
                                    </>
                                  ) : (
                                    <span>No next step</span>
                                  )}
                                </p>
                                <div className="merchant-promo-card-money">
                                  <strong>{money.format(promo.fundingCents / 100)}</strong>
                                  <Badge variant="outline" size="sm">
                                    {promo.confidence}{" "}
                                    <span className="merchant-promo-muted">{promo.chance}%</span>
                                  </Badge>
                                </div>
                                <footer>
                                  <span>Starts {dayLabel.format(promoDate(promo.startDate))}</span>
                                  <Owner name={promo.owner} />
                                  {actions(promo)}
                                </footer>
                              </KanbanItem>
                            ))}
                          </KanbanColumnContent>
                          {!collapsed && (
                            <Button
                              variant="ghost"
                              className="merchant-promo-add-card"
                              disabled={book.locked}
                              onClick={(event) => create(event.currentTarget, stage)}
                            >
                              <Plus data-icon="inline-start" />
                              Add promo
                            </Button>
                          )}
                        </KanbanColumn>
                      );
                    })}
                  </KanbanBoard>
                </Kanban>
              </TabsContent>
              <TabsContent
                value="calendar"
                hidden={view !== "calendar"}
                className="merchant-promo-panel"
              >
                <EventCalendar<CalendarData>
                  className="merchant-promo-calendar"
                  events={calendarEvents}
                  date={date}
                  onDateChange={setDate}
                  defaultView="month"
                  views={["month", "week", "day", "agenda"]}
                  weekStartsOn={1}
                  fixedWeeks
                  timeZone="UTC"
                  interactions={{
                    drag: !book.locked,
                    resize: !book.locked,
                    selectSlot: !book.locked,
                  }}
                  onEventClick={(occurrence, event) => {
                    const promo = promos.find(
                      (promo) => promo.id === occurrence.event.data?.promoId,
                    );
                    if (promo) openEditor(promo, "view", event.currentTarget);
                  }}
                  onSlotClick={(slot, event) =>
                    create(event.currentTarget, "Brief", promoDateKey(slot.date))
                  }
                  onEventUpdate={(update) => {
                    const data = update.event.data;
                    const promo = promos.find((promo) => promo.id === data?.promoId);
                    if (!promo || promo.locked || book.locked || !data) return false;
                    const key = promoDateKey(update.start);
                    if (data.kind === "start") {
                      if (key < promo.createdDate) return false;
                      patch(promo.id, { startDate: key }, `${promo.title}: start date moved.`);
                    } else {
                      patch(
                        promo.id,
                        {
                          nextDate: key,
                          nextTime: update.start.toISOString().slice(11, 16),
                          nextMinutes: Math.max(
                            1,
                            Math.round((update.end.getTime() - update.start.getTime()) / 60_000),
                          ),
                        },
                        `${promo.title}: next step rescheduled.`,
                      );
                    }
                    return true;
                  }}
                  renderEvent={({ occurrence }) => (
                    <span className="merchant-promo-calendar-event">{occurrence.event.title}</span>
                  )}
                  classNames={{ monthRow: "min-h-[106px]", monthDayNumber: "text-xs" }}
                >
                  <EventCalendarNav>
                    <EventCalendarNavToday />
                    <EventCalendarNavPrev />
                    <EventCalendarNavNext />
                    <EventCalendarTitle />
                    <CalendarViews />
                  </EventCalendarNav>
                  <EventCalendarContent />
                </EventCalendar>
              </TabsContent>
              <TabsContent
                value="timeline"
                hidden={view !== "timeline"}
                className="merchant-promo-panel"
              >
                <Gantt<MerchantPromotion>
                  className="merchant-promo-timeline"
                  events={timelineEvents}
                  resources={resources}
                  date={date}
                  onDateChange={setDate}
                  defaultScale="quarter"
                  timeZone="UTC"
                  columns={timelineColumns}
                  rowCheckboxes={false}
                  parentScheduling={false}
                  treePanel={{
                    width: mobile ? 180 : 420,
                    minWidth: 160,
                    maxWidth: 640,
                    nameColumnWidth: mobile ? 180 : 236,
                  }}
                  i18n={{ labels: { resources: "Promo" } }}
                  interactions={{ drag: !book.locked, resize: !book.locked, selectSlot: false }}
                  onEventClick={(occurrence, event) => {
                    const promo = promos.find((promo) => promo.id === occurrence.event.id);
                    if (promo) openEditor(promo, "view", event.currentTarget);
                  }}
                  onResourceClick={({ resource, isGroup }, event) => {
                    if (!isGroup) {
                      const promo = promos.find((promo) => promo.id === resource.id);
                      if (promo) openEditor(promo, "view", event.currentTarget);
                    }
                  }}
                  onEventUpdate={(update) => {
                    const promo = promos.find((promo) => promo.id === update.event.id);
                    if (!promo || promo.locked || book.locked) return false;
                    const createdDate = promoDateKey(update.start);
                    const startDate = promoDateKey(new Date(update.end.getTime() - 86_400_000));
                    if (startDate < createdDate) return false;
                    patch(
                      promo.id,
                      { createdDate, startDate },
                      `${promo.title}: timeline updated.`,
                    );
                    return true;
                  }}
                  renderEvent={({ occurrence }) => (
                    <span className="merchant-promo-timeline-event">
                      <strong>{occurrence.event.title}</strong>
                      <span>{occurrence.event.progress}%</span>
                      <span>
                        {compact.format((occurrence.event.data?.fundingCents ?? 0) / 100)}
                      </span>
                    </span>
                  )}
                >
                  <GanttNav />
                  <GanttView />
                </Gantt>
              </TabsContent>
            </Tabs>
            {message && (
              <p className="merchant-promo-status" role="status">
                {message}
              </p>
            )}
          </Frame>
        )}
      />

      <Sheet
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
      >
        <SheetContent className="merchant-promo-editor" onCloseAutoFocus={closeFocus}>
          <SheetHeader>
            <SheetTitle>
              {editor?.kind === "create"
                ? "New Promo"
                : editor?.kind === "view"
                  ? "Promo details"
                  : "Edit Promo"}
            </SheetTitle>
            <SheetDescription>
              {editor
                ? `${supplierName(editor.promo.supplierId)} · ${editor.promo.mechanic}`
                : "Promotion details"}
            </SheetDescription>
          </SheetHeader>
          {editor && (
            <form id="merchant-promo-form" className="merchant-promo-form" onSubmit={save}>
              <Accordion type="multiple" defaultValue={["promo"]}>
                <AccordionItem value="promo">
                  <AccordionTrigger>Promo</AccordionTrigger>
                  <AccordionContent>
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="merchant-promo-title">Title</FieldLabel>
                        <Input
                          id="merchant-promo-title"
                          required
                          maxLength={160}
                          placeholder="Winter bundle, 8 stores"
                          value={editor.promo.title}
                          disabled={!editable}
                          onChange={(event) => draft({ title: event.target.value })}
                        />
                      </Field>
                      <div className="merchant-promo-form-pair">
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-supplier">Supplier</FieldLabel>
                          <Choice
                            id="merchant-promo-supplier"
                            label="Supplier"
                            value={editor.promo.supplierId}
                            disabled={!editable}
                            onChange={(value) => draft({ supplierId: value })}
                            options={promoSuppliers.map((supplier) => ({
                              value: supplier.id,
                              label: supplier.name,
                            }))}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-mechanic">Mechanic</FieldLabel>
                          <Choice
                            id="merchant-promo-mechanic"
                            label="Mechanic"
                            value={editor.promo.mechanic}
                            disabled={!editable}
                            onChange={(value) => draft({ mechanic: value })}
                            options={promoMechanics}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-stage">Stage</FieldLabel>
                          <Choice
                            id="merchant-promo-stage"
                            label="Stage"
                            value={editor.promo.stage}
                            disabled={!editable}
                            onChange={(value) =>
                              draft({
                                stage: value as PromoStage,
                                chance: promoChance[value as PromoStage],
                              })
                            }
                            options={promoStages}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-owner">Owner</FieldLabel>
                          <Choice
                            id="merchant-promo-owner"
                            label="Owner"
                            value={editor.promo.owner}
                            disabled={!editable}
                            onChange={(value) => draft({ owner: value })}
                            options={promoOwners}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-funding">Funding</FieldLabel>
                          <NumberField
                            id="merchant-promo-funding"
                            min={0}
                            max={1_000_000_000}
                            step={0.01}
                            value={editor.promo.fundingCents / 100}
                            disabled={!editable}
                            onValueChange={(value) =>
                              draft({ fundingCents: Math.round((value ?? 0) * 100) })
                            }
                          >
                            <NumberFieldGroup>
                              <span aria-hidden="true">$</span>
                              <NumberFieldInput aria-label="Funding in US dollars" />
                              <span aria-hidden="true">USD</span>
                            </NumberFieldGroup>
                          </NumberField>
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-start">Start date</FieldLabel>
                          <DateChoice
                            id="merchant-promo-start"
                            label="Start date"
                            value={editor.promo.startDate}
                            disabled={!editable || book.locked}
                            onChange={(value) => draft({ startDate: value })}
                          />
                          {editor.kind === "create" && (
                            <FieldDescription>A 45-day default cycle.</FieldDescription>
                          )}
                        </Field>
                      </div>
                    </FieldGroup>
                    {editor.promo.locked && (
                      <p className="merchant-promo-form-notice">
                        <LockKeyhole />
                        Funding signed. Locked by finance.
                      </p>
                    )}
                    {book.locked && !editor.promo.locked && (
                      <p className="merchant-promo-form-notice">
                        <LockKeyhole />
                        Calendar dates are locked.
                      </p>
                    )}
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="outlook">
                  <AccordionTrigger>
                    Outlook{" "}
                    <span className="merchant-promo-accordion-summary">
                      {editor.promo.chance}% · {editor.promo.confidence}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <FieldGroup className="merchant-promo-form-pair">
                      <Field>
                        <FieldLabel htmlFor="merchant-promo-probability">Probability</FieldLabel>
                        <NumberField
                          id="merchant-promo-probability"
                          value={editor.promo.chance}
                          min={0}
                          max={100}
                          step={1}
                          disabled={
                            !editable || ["Approved", "Declined"].includes(editor.promo.stage)
                          }
                          onValueChange={(value) => draft({ chance: value ?? 0 })}
                        >
                          <NumberFieldGroup>
                            <NumberFieldInput aria-label="Probability percentage" />
                            <span aria-hidden="true">%</span>
                          </NumberFieldGroup>
                        </NumberField>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="merchant-promo-confidence">Confidence</FieldLabel>
                        <Choice
                          id="merchant-promo-confidence"
                          label="Confidence"
                          value={editor.promo.confidence}
                          disabled={!editable}
                          onChange={(value) =>
                            draft({ confidence: value as MerchantPromotion["confidence"] })
                          }
                          options={["Low", "Medium", "High"]}
                        />
                      </Field>
                    </FieldGroup>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="next">
                  <AccordionTrigger>
                    Next step{" "}
                    <span className="merchant-promo-accordion-summary">
                      {editor.promo.nextStep || "No next step"}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="merchant-promo-next-step">Next step</FieldLabel>
                        <Input
                          id="merchant-promo-next-step"
                          value={editor.promo.nextStep}
                          maxLength={160}
                          disabled={!editable}
                          onChange={(event) => draft({ nextStep: event.target.value })}
                          placeholder="Agree store allocation"
                        />
                      </Field>
                      <div className="merchant-promo-form-pair">
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-next-kind">Type</FieldLabel>
                          <Choice
                            id="merchant-promo-next-kind"
                            label="Next step type"
                            value={editor.promo.nextKind}
                            disabled={!editable}
                            onChange={(value) => draft({ nextKind: value })}
                            options={[
                              "Task",
                              "Call",
                              "Meeting",
                              "Email",
                              "Store visit",
                              "Demo",
                              "Review",
                            ]}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="merchant-promo-next-date">Date</FieldLabel>
                          <DateChoice
                            id="merchant-promo-next-date"
                            label="Next step date"
                            value={editor.promo.nextDate}
                            disabled={!editable || book.locked}
                            onChange={(value) => draft({ nextDate: value })}
                          />
                        </Field>
                        {!["Task", "Email"].includes(editor.promo.nextKind) && (
                          <>
                            <Field>
                              <FieldLabel htmlFor="merchant-promo-next-time">Time (UTC)</FieldLabel>
                              <Input
                                id="merchant-promo-next-time"
                                type="time"
                                value={editor.promo.nextTime}
                                disabled={!editable || book.locked}
                                onChange={(event) => draft({ nextTime: event.target.value })}
                              />
                            </Field>
                            <Field>
                              <FieldLabel htmlFor="merchant-promo-duration">
                                Duration (minutes)
                              </FieldLabel>
                              <NumberField
                                id="merchant-promo-duration"
                                value={editor.promo.nextMinutes}
                                min={15}
                                max={1440}
                                step={1}
                                disabled={!editable || book.locked}
                                onValueChange={(value) => draft({ nextMinutes: value ?? 60 })}
                              >
                                <NumberFieldGroup>
                                  <NumberFieldInput aria-label="Next step duration in minutes" />
                                </NumberFieldGroup>
                              </NumberField>
                            </Field>
                          </>
                        )}
                      </div>
                    </FieldGroup>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="details">
                  <AccordionTrigger>
                    Details{" "}
                    <span className="merchant-promo-accordion-summary">
                      {editor.promo.repeat ? "Repeat" : "First run"} · via {editor.promo.channel}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <FieldGroup className="merchant-promo-form-pair">
                      <Field>
                        <FieldLabel htmlFor="merchant-promo-run">Run</FieldLabel>
                        <Choice
                          id="merchant-promo-run"
                          label="Run"
                          value={editor.promo.repeat ? "Repeat" : "First run"}
                          disabled={!editable}
                          onChange={(value) => draft({ repeat: value === "Repeat" })}
                          options={["First run", "Repeat"]}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="merchant-promo-channel">Channel</FieldLabel>
                        <Choice
                          id="merchant-promo-channel"
                          label="Channel"
                          value={editor.promo.channel}
                          disabled={!editable}
                          onChange={(value) => draft({ channel: value })}
                          options={["Supplier", "In store", "Online"]}
                        />
                      </Field>
                    </FieldGroup>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="note">
                  <AccordionTrigger>
                    Note{" "}
                    <span className="merchant-promo-accordion-summary">
                      {editor.promo.note || "No note"}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <Field>
                      <FieldLabel htmlFor="merchant-promo-note">Note</FieldLabel>
                      <Textarea
                        id="merchant-promo-note"
                        maxLength={2000}
                        value={editor.promo.note}
                        disabled={!editable}
                        onChange={(event) => draft({ note: event.target.value })}
                      />
                    </Field>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              {error && <FieldError role="alert">{error}</FieldError>}
            </form>
          )}
          <SheetFooter>
            <Button variant="outline" onClick={() => setEditor(null)}>
              {editor?.kind === "view" ? "Close" : "Cancel"}
            </Button>
            {editor?.kind === "view" ? (
              !editor.promo.locked && (
                <Button
                  onClick={() => {
                    setError("");
                    setEditor({ ...editor, kind: "edit" });
                  }}
                >
                  Edit promo
                </Button>
              )
            ) : (
              <Button
                type="submit"
                form="merchant-promo-form"
                disabled={!editable || !editor?.promo.title.trim()}
              >
                {editor?.kind === "create" ? "Create promo" : "Save changes"}
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <AlertDialog
        open={deleteIds.length > 0}
        onOpenChange={(open) => {
          if (!open) setDeleteIds([]);
        }}
      >
        <AlertDialogContent onCloseAutoFocus={closeFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleting.length === 1 ? "Delete promo?" : `Delete ${deleting.length} promos?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting.length === 1
                ? deleting[0].title
                : "Remove the selected promotions from every view."}{" "}
              You can undo this change.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                change(
                  (records) =>
                    records.filter((promo) => !deleteIds.includes(promo.id) || promo.locked),
                  `${deleting.length} promotion${deleting.length === 1 ? "" : "s"} deleted.`,
                );
                setDeleteIds([]);
                setSelected([]);
                opener.current = searchRef.current;
              }}
            >
              Delete promo{deleting.length === 1 ? "" : "s"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={lockOpen} onOpenChange={setLockOpen}>
        <AlertDialogContent onCloseAutoFocus={closeFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {book.locked ? "Unlock Promo Calendar?" : "Lock Promo Calendar?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {allSummary.count} promos: {allSummary.approvedCount} approved, worth{" "}
              {compact.format(allSummary.approvedCents / 100)}, and {allSummary.openCount} still in
              planning. {allSummary.overdue} planning promotions are past their start date.{" "}
              {book.locked
                ? "Unlock to add promotions and move scheduled dates."
                : "Scheduled dates will stay fixed while you review and update other promotion details."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setBook((current) => ({
                  ...current,
                  locked: !current.locked,
                  history: [
                    ...current.history.slice(-19),
                    { records: current.records, locked: current.locked },
                  ],
                }));
                setMessage(book.locked ? "Promo calendar unlocked." : "Promo calendar locked.");
              }}
            >
              {book.locked ? "Unlock Calendar" : "Lock Calendar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
