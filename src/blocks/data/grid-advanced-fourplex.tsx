import { useMemo, useRef, useState, type RefObject } from "react";
import { ChevronRight, Copy, EllipsisVertical, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DataGridTableFootRow,
  DataGridTableFootRowCell,
} from "@/components/reui/data-grid/data-grid-table";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { DomainGridSurface, useDomainGrid, type DomainColumn } from "./grid-advanced-model-grid";
import { Choice, GridFrame, NumericField, TableOptions } from "./grid-advanced-shared";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { cn } from "./grid-advanced-utils";
import {
  addFourplexLine,
  changeFourplexBasis,
  commitFourplexCells,
  createFourplexBook,
  fourplexBasisOptions,
  fourplexGroups,
  fourplexIsPercent,
  readFourplex,
  removeFourplexLine,
  resetFourplexLine,
  updateFourplexLine,
  type FourplexBook,
  type FourplexGroup,
  type FourplexLine,
} from "./grid-advanced-fourplex-model";
import "./grid-advanced-fourplex.css";

type Summary =
  | "effective-rent"
  | "noi"
  | "cash-available"
  | "debt"
  | "cash-roi"
  | "net-cash"
  | "equity"
  | "appreciation";
type FinanceRecord = {
  id: string;
  name: string;
  group: FourplexGroup;
  line?: FourplexLine;
  summary?: Summary;
  children?: FinanceRecord[];
};
const groupLabels: Record<FourplexGroup, string> = {
  "GROWTH RATES": "Growth Rates",
  REVENUES: "Revenues",
  EXPENSES: "Expenses",
  "CASH FLOW": "Cash Flow",
  RETURNS: "Returns",
};
const groupDescriptions: Partial<Record<FourplexGroup, string>> = {
  REVENUES: "Gross Income",
  EXPENSES: "Total Expenses",
  "CASH FLOW": "Net Cash Flow",
  RETURNS: "Total Return",
};
const format = (value: number) => Math.round(value).toLocaleString("en-US");
const amount = (value: number) => (value < 0 ? `(${format(-value)})` : format(value));
const percent = (value: number | null) => (value === null ? "—" : `${value.toFixed(1)}%`);
const compactIcon =
  "h-6 w-6 min-h-0 min-w-0 p-0 text-[length:12px] font-normal tracking-normal normal-case";
const compactControl =
  "h-6 min-h-0 min-w-0 px-0 py-0 text-[length:12px] font-normal tracking-normal normal-case data-[size=sm]:h-6";
const parse = (raw: string) => {
  const cleaned = raw
    .trim()
    .replace(/[$,%\s]/g, "")
    .replace(/^\((.*)\)$/, "-$1");
  const value = Number(cleaned);
  return cleaned && Number.isFinite(value) ? value : undefined;
};

export function ProForma() {
  const [book, setBook] = useState(createFourplexBook);
  const [history, setHistory] = useState<FourplexBook[]>([]);
  const [years, setYears] = useState("10 Years");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [focus, setFocus] = useState(0);
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [rename, setRename] = useState("");
  const [renameError, setRenameError] = useState("");
  const nextId = useRef(0);
  const rowActions = useRef<Record<string, HTMLButtonElement | null>>({});
  const addActions = useRef<Record<string, HTMLButtonElement | null>>({});
  const undoAction = useRef<HTMLButtonElement | null>(null);
  const menuFocusDestination = useRef<"line" | "editor" | null>(null);
  const nameInput = useRef<HTMLInputElement | null>(null);
  const editorNameInput = useRef<HTMLInputElement | null>(null);
  const model = useMemo(() => readFourplex(book), [book]);
  const mobile = useIsMobile();
  const count = years === "5 Years" ? 5 : 10;
  const change = (next: FourplexBook, message = "Updated pro forma") => {
    if (next === book) return;
    setHistory((current) => [...current, book].slice(-40));
    setBook(next);
    setStatus(message);
  };
  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setBook(previous);
    setHistory((current) => current.slice(0, -1));
    setRenaming(null);
    setStatus("Last change undone");
  };
  const addLine = (group: Exclude<FourplexGroup, "GROWTH RATES">, duplicateId?: string) => {
    const id = `local-line-${++nextId.current}`;
    const next = addFourplexLine(book, group, id, duplicateId);
    const line = next.lines.find((entry) => entry.id === id)!;
    change(next, `${line.name} added to ${groupLabels[group]}`);
    setCollapsed((current) => current.filter((name) => name !== group));
    setRename(line.name);
    setRenameError("");
    setRenaming(id);
  };
  const finishRename = () => {
    const line = book.lines.find((entry) => entry.id === renaming);
    if (!line) return;
    try {
      if (rename.trim() !== line.name)
        change(updateFourplexLine(book, line.id, rename, line.value), "Line renamed");
      setRenaming(null);
      setRenameError("");
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : "Check this line name.");
    }
  };

  const data = useMemo<FinanceRecord[]>(() => {
    const computed = (id: Summary, name: string, group: FourplexGroup): FinanceRecord => ({
      id,
      name,
      group,
      summary: id,
    });
    const children = (group: FourplexGroup) =>
      book.lines
        .filter((line) => line.group === group)
        .flatMap((line): FinanceRecord[] => [
          { id: line.id, name: line.name, group, line },
          ...(line.role === "vacancy" ? [computed("effective-rent", "Effective Rent", group)] : []),
        ]);
    return fourplexGroups.flatMap((group): FinanceRecord[] => {
      const records = children(group);
      if (group === "CASH FLOW")
        records.unshift(
          computed("cash-available", "Cash Available", group),
          computed("debt", "Debt Service", group),
          computed("cash-roi", "Cash ROI", group),
        );
      if (group === "RETURNS")
        records.unshift(
          computed("net-cash", "Net Cash Flow", group),
          computed("equity", "Equity Accrued", group),
          computed("appreciation", "Appreciation", group),
        );
      return [
        ...(group === "CASH FLOW" ? [computed("noi", "NOI", "EXPENSES")] : []),
        { id: `group-${group}`, name: group, group, children: records },
      ];
    });
  }, [book.lines]);
  const annual = (record: FinanceRecord, year: number): number | null => {
    if (record.line) return model.annual(record.line, year);
    if (record.children) {
      if (record.group === "REVENUES") return model.income(year);
      if (record.group === "EXPENSES") return model.expenses(year);
      if (record.group === "CASH FLOW") return model.netCashFlow(year);
      if (record.group === "RETURNS") return model.totalReturn(year);
      return null;
    }
    switch (record.summary) {
      case "effective-rent":
        return model.effectiveRent(year);
      case "noi":
        return model.noi(year);
      case "cash-available":
        return model.cashAvailable(year);
      case "debt":
        return model.debtService(year);
      case "cash-roi":
        return model.cashRoi(year);
      case "net-cash":
        return model.netCashFlow(year);
      case "equity":
        return model.principal(year);
      case "appreciation":
        return model.appreciation(year);
      default:
        return null;
    }
  };
  const displayed = (record: FinanceRecord, year: number) => {
    const value = annual(record, year);
    if (record.summary === "cash-roi" || record.line?.group === "GROWTH RATES")
      return percent(value);
    return value === null ? "" : amount(value);
  };
  const copyValues = async (record: FinanceRecord) => {
    try {
      await navigator.clipboard.writeText(
        Array.from({ length: count }, (_, year) => {
          const value = annual(record, year);
          return value === null ? "" : String(value);
        }).join("\t"),
      );
      setStatus(`${record.name} year values copied`);
    } catch {
      toast.error("Clipboard access is unavailable. Select the cells and copy them.");
    }
  };
  const columns: DomainColumn<FinanceRecord>[] = [
    {
      id: "expand",
      header: () => <span className="sr-only">Expand</span>,
      size: 28,
      enableSorting: false,
      enableResizing: false,
      enableHiding: false,
      cell: ({ row }) =>
        row.getCanExpand() && (
          <Button
            variant="ghost"
            size="icon-xs"
            className={cn("fourplex-expand", compactIcon)}
            aria-label={`${row.getIsExpanded() ? "Collapse" : "Expand"} ${groupLabels[row.original.group]}`}
            aria-expanded={row.getIsExpanded()}
            onClick={() => row.toggleExpanded()}
          >
            <ChevronRight className={cn("size-3", row.getIsExpanded() && "rotate-90")} />
          </Button>
        ),
    },
    {
      id: "name",
      accessorKey: "name",
      header: () => "Line item",
      size: mobile ? 120 : 264,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const record = row.original;
        if (record.children)
          return (
            <div className="fourplex-group-name" data-fourplex-group={record.group}>
              <span>{record.name}</span>
              <span className="fourplex-group-description">{groupDescriptions[record.group]}</span>
              {record.group !== "GROWTH RATES" && (
                <Button
                  ref={(node) => {
                    addActions.current[record.group] = node;
                  }}
                  variant="ghost"
                  size="icon-xs"
                  className={cn("fourplex-add", compactIcon)}
                  aria-label={`Add line to ${groupLabels[record.group]}`}
                  onClick={() => addLine(record.group as Exclude<FourplexGroup, "GROWTH RATES">)}
                >
                  <Plus />
                </Button>
              )}
            </div>
          );
        return renaming === record.id ? (
          <div>
            <Input
              ref={nameInput}
              autoFocus
              aria-label="Line Item"
              className="fourplex-name-input"
              value={rename}
              aria-invalid={!!renameError}
              onChange={(event) => setRename(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  finishRename();
                }
                if (event.key === "Escape") {
                  event.stopPropagation();
                  setRenaming(null);
                }
              }}
              onBlur={finishRename}
            />
            {renameError && (
              <span role="alert" className="text-xs text-destructive">
                {renameError}
              </span>
            )}
          </div>
        ) : (
          <span
            className="fourplex-line-name"
            title={record.name}
            data-fourplex-summary={record.summary}
          >
            {record.name}
          </span>
        );
      },
    },
    {
      id: "basis",
      accessorFn: (record) => record.line?.basis ?? "",
      header: () => "Basis",
      size: mobile ? 122 : 108,
      enableSorting: false,
      cell: ({ row }) => {
        const { line, summary } = row.original;
        if (summary === "debt")
          return (
            <FinanceSelect
              label="Debt Service basis"
              value={String(book.term)}
              options={[...new Set([15, 20, 25, 30, book.term])]
                .sort((a, b) => a - b)
                .map((term) => ({ value: String(term), label: `${term} yr Loan` }))}
              onChange={(term) => change({ ...book, term: Number(term) }, "Loan term updated")}
              className={cn("fourplex-basis", compactControl)}
            />
          );
        if (summary === "cash-roi")
          return <span className="text-xs text-muted-foreground">On Cash In</span>;
        if (!line) return null;
        const options = fourplexBasisOptions(line);
        return options.length > 1 ? (
          <FinanceSelect
            label={`${line.name} basis`}
            value={line.basis}
            options={options.map((basis) => ({ value: basis, label: basis }))}
            onChange={(basis) =>
              change(changeFourplexBasis(book, line.id, basis), `${line.name} basis updated`)
            }
            className={cn("fourplex-basis", compactControl)}
          />
        ) : (
          <span className="text-xs text-muted-foreground">{line.basis}</span>
        );
      },
    },
    {
      id: "monthly",
      accessorFn: (record) => record.line?.value ?? (annual(record, 0) ?? 0) / 12,
      header: () => "Monthly",
      size: 88,
      enableSorting: false,
      cell: ({ row }) => {
        const record = row.original;
        if (record.line)
          return (
            <span aria-label={`Edit ${record.name}`} className="fourplex-input-value">
              {fourplexIsPercent(record.line)
                ? percent(record.line.value)
                : amount(record.line.value)}
              {record.line.basis === "Annual" && <span className="text-muted-foreground">/yr</span>}
            </span>
          );
        if (record.group === "RETURNS" || record.summary === "cash-roi") return null;
        const value = annual(record, 0);
        return value === null ? null : <span className="font-medium">{amount(value / 12)}</span>;
      },
      meta: {
        cellClassName: "text-right",
        cellEdit: {
          control: "text",
          editable: (record) => !!(record as FinanceRecord).line,
          parse: (raw, context) => {
            const value = parse(raw),
              line = (context as FinanceRecord).line;
            return value === undefined ||
              !line ||
              (fourplexIsPercent(line) && (value < 0 || value > 100)) ||
              ((line.group === "REVENUES" || line.group === "EXPENSES") && value < 0)
              ? undefined
              : value;
          },
          format: String,
        },
      },
    },
    ...Array.from({ length: count }, (_, year): DomainColumn<FinanceRecord> => ({
      id: `year-${year}`,
      accessorFn: (record) => annual(record, year),
      header: () => (
        <Button
          variant="ghost"
          size="sm"
          className={cn("fourplex-year", compactControl)}
          aria-pressed={focus === year}
          onClick={() => setFocus(year)}
        >
          Year {year + 1}
        </Button>
      ),
      size: 70,
      enableSorting: false,
      cell: ({ row }) => (
        <span
          aria-label={row.original.line ? `Edit ${row.original.name} Year ${year + 1}` : undefined}
          data-value={annual(row.original, year) ?? undefined}
          className={cn(
            "tabular-nums",
            row.original.line &&
              book.overrides[row.original.id]?.[year] !== undefined &&
              "fourplex-input-value",
          )}
        >
          {displayed(row.original, year)}
        </span>
      ),
      meta: {
        headerTitle: `Year ${year + 1}`,
        cellClassName: cn("text-right", focus === year && "fourplex-focus"),
        cellEdit: {
          control: "text",
          editable: (record) => !!(record as FinanceRecord).line,
          parse: (raw) => parse(raw),
          format: (value) => String(value ?? ""),
        },
      },
    })),
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      size: 28,
      enableSorting: false,
      enableResizing: false,
      cell: ({ row }) => {
        const record = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                ref={(node) => {
                  rowActions.current[record.id] = node;
                }}
                variant="ghost"
                size="icon-xs"
                className={cn("fourplex-row-action", compactIcon)}
                aria-label={`Actions for ${record.children ? (groupDescriptions[record.group] ?? groupLabels[record.group]) : record.name}`}
              >
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onCloseAutoFocus={(event) => {
                const destination = menuFocusDestination.current;
                menuFocusDestination.current = null;
                if (destination) {
                  event.preventDefault();
                  (destination === "line" ? nameInput : editorNameInput).current?.focus();
                }
              }}
            >
              <DropdownMenuGroup>
                {record.line && (
                  <>
                    <DropdownMenuItem
                      onSelect={() => {
                        menuFocusDestination.current = "editor";
                        setEditing(record.id);
                      }}
                    >
                      Edit Line
                    </DropdownMenuItem>
                    {record.line.group !== "GROWTH RATES" && (
                      <DropdownMenuItem
                        onSelect={() => {
                          // Keep the newly mounted name input focused when the menu closes.
                          menuFocusDestination.current = "line";
                          addLine(
                            record.line!.group as Exclude<FourplexGroup, "GROWTH RATES">,
                            record.id,
                          );
                        }}
                      >
                        <Copy />
                        Duplicate
                      </DropdownMenuItem>
                    )}
                  </>
                )}
                <DropdownMenuItem onSelect={() => void copyValues(record)}>
                  Copy Values
                </DropdownMenuItem>
                {record.line && (
                  <>
                    <DropdownMenuItem
                      onSelect={() =>
                        change(resetFourplexLine(book, record.id), `${record.name} reset`)
                      }
                    >
                      Reset Value
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => {
                        change(removeFourplexLine(book, record.id), `${record.name} removed`);
                        requestAnimationFrame(() =>
                          (addActions.current[record.group] ?? undoAction.current)?.focus(),
                        );
                      }}
                    >
                      <Trash2 />
                      Remove Line
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
  const table = useDomainGrid({
    data,
    columns,
    getRowId: (record) => record.id,
    getSubRows: (record) => record.children,
    expanded: Object.fromEntries(
      data
        .filter((record) => record.children && !collapsed.includes(record.group))
        .map((record) => [record.id, true]),
    ),
    onExpandedChange: (next) =>
      setCollapsed(
        next === true
          ? []
          : data
              .filter((record) => record.children && !next[record.id])
              .map((record) => record.group),
      ),
  });
  const editingLine = book.lines.find((line) => line.id === editing);
  return (
    <GridFrame
      title="Fourplex Pro Forma"
      className="fourplex"
      description={`Year ${focus + 1} · NOI ${format(model.noi(focus))} · Cash Flow ${format(model.netCashFlow(focus))} · Total ROI ${percent(model.totalRoi(focus))}`}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
          event.preventDefault();
          undo();
        }
      }}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            className="fourplex-undo"
            ref={undoAction}
            aria-label="Undo"
            disabled={!history.length}
            onClick={undo}
          >
            <RefreshCw className="sm:hidden" />
            <span className="hidden sm:inline">Undo</span>
          </Button>
          <Choice
            label="Forecast period"
            value={years}
            options={["5 Years", "10 Years"]}
            onChange={(next) => {
              setYears(next);
              if (next === "5 Years") setFocus((year) => Math.min(4, year));
            }}
          />
          <TableOptions
            label="View"
            columns={[...fourplexGroups]}
            hidden={collapsed}
            setHidden={setCollapsed}
          />
          <Button
            variant="outline"
            size="sm"
            aria-label="Reset"
            onClick={() => {
              change(createFourplexBook(), "Pro forma reset");
              setRenaming(null);
            }}
          >
            <RefreshCw />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </>
      }
    >
      <div className="fourplex-assumptions">
        {(
          [
            ["Price", "price"],
            ["Down", "down"],
            ["Closing", "closing"],
            ["Rate", "rate"],
            ["Term", "term"],
          ] as const
        ).map(([label, key]) => (
          <label key={key} className="fourplex-assumption">
            {label}
            <NumericField
              label={label}
              value={book[key]}
              min={key === "term" ? 1 : 0}
              max={key === "down" ? 100 : key === "rate" ? 100 : key === "term" ? 50 : undefined}
              step={key === "rate" ? 0.1 : 1}
              className="fourplex-number"
              onValueChange={(value) => change({ ...book, [key]: value }, `${label} updated`)}
            />
            {key === "down" || key === "rate" ? "%" : key === "term" ? "yr" : ""}
          </label>
        ))}
        <span className="fourplex-loan">
          Loan <b>${(model.loan / 1000).toFixed(1)}K</b> · Cash In{" "}
          <b>${(model.cash / 1000).toFixed(1)}K</b> · Payment <b>{format(model.payment)}/mo</b>
        </span>
      </div>
      <DomainGridSurface
        table={table}
        scrollArea="both"
        className="fourplex-grid"
        layout={{
          cellBorder: true,
          dense: true,
          headerSticky: true,
          cellSelection: true,
          cellSelectionMode: "range",
          cellEditMode: "click",
          cellEditEnterAdvance: true,
        }}
        footerContent={
          <DataGridTableFootRow>
            <DataGridTableFootRowCell colSpan={4} className="fourplex-total-label">
              TOTAL ROI <span>On cash in</span>
            </DataGridTableFootRowCell>
            {Array.from({ length: count }, (_, year) => (
              <DataGridTableFootRowCell
                key={year}
                className={cn("fourplex-total-value", focus === year && "fourplex-focus")}
              >
                <span data-value={model.totalRoi(year) ?? undefined}>
                  {percent(model.totalRoi(year))}
                </span>
              </DataGridTableFootRowCell>
            ))}
            <DataGridTableFootRowCell />
          </DataGridTableFootRow>
        }
        onCellsChange={(details) => {
          if (details.changes.length) {
            try {
              change(
                commitFourplexCells(
                  book,
                  details.changes.map((entry) => ({
                    id: entry.row.id,
                    columnId: entry.columnId,
                    value: Number(entry.value),
                  })),
                ),
                `${details.changes.length} cells updated`,
              );
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Check these cells.");
            }
          }
          if (details.rejected.length)
            toast.error(`${details.rejected.length} read-only or invalid cells skipped`);
        }}
      />
      <footer className="fourplex-footer">
        <span>
          <span className="fourplex-input-value">Blue figures</span> are inputs. Click a cell to
          edit or paste a range. Ctrl/⌘ + Z to undo.
        </span>
        <span role="status">{status || "Click a year to focus it."}</span>
      </footer>
      {editingLine && (
        <FourplexLineEditor
          key={editingLine.id}
          book={book}
          line={editingLine}
          nameInput={editorNameInput}
          returnFocus={() => rowActions.current[editingLine.id]?.focus()}
          onClose={() => {
            setEditing(null);
          }}
          onSave={(next) => {
            change(next, "Line updated");
            setEditing(null);
          }}
        />
      )}
    </GridFrame>
  );
}

function FourplexLineEditor({
  book,
  line,
  nameInput,
  returnFocus,
  onClose,
  onSave,
}: {
  book: FourplexBook;
  line: FourplexLine;
  nameInput: RefObject<HTMLInputElement | null>;
  returnFocus: () => void;
  onClose: () => void;
  onSave: (book: FourplexBook) => void;
}) {
  const [draft, setDraft] = useState(book);
  const [name, setName] = useState(line.name);
  const [error, setError] = useState("");
  const current = draft.lines.find((entry) => entry.id === line.id)!;
  const label = fourplexIsPercent(current)
    ? "Percentage"
    : current.basis === "Annual"
      ? "Annual Amount"
      : "Monthly Amount";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="fourplex-editor top-4 right-4 bottom-4 left-auto max-w-none translate-x-0 translate-y-0 gap-0 p-0 sm:max-w-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          nameInput.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Edit Line</DialogTitle>
          <DialogDescription>
            {line.name}, in the {groupLabels[line.group]} section.
          </DialogDescription>
        </DialogHeader>
        <form
          className="fourplex-editor-form"
          onSubmit={(event) => {
            event.preventDefault();
            try {
              onSave(updateFourplexLine(draft, line.id, name, current.value));
            } catch (error) {
              setError(error instanceof Error ? error.message : "Check this line.");
            }
          }}
        >
          <div className="fourplex-editor-fields">
            <Field>
              <FieldLabel htmlFor="fourplex-line-name">Name</FieldLabel>
              <Input
                ref={nameInput}
                id="fourplex-line-name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <FinanceSelect
              field
              label="Basis"
              value={current.basis}
              options={fourplexBasisOptions(current).map((basis) => ({
                value: basis,
                label: basis,
              }))}
              onChange={(basis) => setDraft(changeFourplexBasis(draft, line.id, basis))}
            />
            <Field>
              <FieldLabel htmlFor="fourplex-line-value">{label}</FieldLabel>
              <NumberField
                id="fourplex-line-value"
                size="sm"
                value={current.value}
                min={current.group === "CASH FLOW" || current.group === "RETURNS" ? undefined : 0}
                max={fourplexIsPercent(current) ? 100 : undefined}
                step={fourplexIsPercent(current) ? 0.1 : 1}
                onValueChange={(value) => {
                  if (value === null) return;
                  setDraft({
                    ...draft,
                    lines: draft.lines.map((entry) =>
                      entry.id === line.id ? { ...entry, value } : entry,
                    ),
                  });
                }}
              >
                <NumberFieldGroup className="h-7">
                  <NumberFieldInput aria-label={label} className="text-[13px] text-blue-500" />
                </NumberFieldGroup>
              </NumberField>
            </Field>
            <p className="text-sm text-muted-foreground">
              {current.group === "EXPENSES"
                ? "Grows with expense growth."
                : current.group === "REVENUES"
                  ? "Grows with revenue growth."
                  : "Feeds every year column."}
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Line</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
