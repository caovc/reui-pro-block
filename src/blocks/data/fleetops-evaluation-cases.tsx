// Based on the free ReUI c-data-grid-7 and c-alert-4, MIT (c) Keenthemes.
// The detail renderer lives in column metadata so pinning and horizontal
// scrolling still use the native table and its accessible expansion button.
import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, CircleX, TriangleAlert } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import { DataGridTableRowExpand } from "@/components/reui/data-grid/data-grid-table";
import { InvoiceInitials } from "./grid-advanced-invoice-manager-controls";
import { choiceField, searchField } from "./ops-ledger";
import { evaluationCases, releases, type EvaluationCase } from "./fleetops-evaluation-model";
import { reportEnd } from "../application/dash-shared-range-model";

const all = evaluationCases(reportEnd);
export const caseFields = [
  { ...searchField("name", "Case"), placeholder: "Search..." },
  choiceField(
    "suite",
    "Suite",
    all.map((item) => item.suite),
  ),
  choiceField(
    "agent",
    "Agent",
    all.map((item) => item.agent),
  ),
  choiceField(
    "status",
    "Status",
    all.map((item) => item.status),
  ),
  choiceField(
    "impact",
    "Impact",
    all.map((item) => item.impact),
  ),
  choiceField(
    "reviewer",
    "Reviewer",
    all.map((item) => item.reviewer),
  ),
];
export function defaultCaseDetails(rows: EvaluationCase[]) {
  return Object.fromEntries(rows.filter((item) => item.note).map((item) => [item.id, true]));
}
function caseDetail(entry: EvaluationCase) {
  if (!entry.note) return null;
  const Icon =
    entry.status === "Improved" ? CheckCircle2 : entry.status === "Flaky" ? TriangleAlert : CircleX;
  return (
    <div className="sticky start-3 w-[calc(100cqw-2.25rem)] max-w-full py-1">
      <Alert
        role="note"
        variant={
          entry.status === "Improved"
            ? "success"
            : entry.status === "Flaky"
              ? "warning"
              : "destructive"
        }
        className="whitespace-normal"
      >
        <Icon />
        <AlertTitle>{entry.note.title}</AlertTitle>
        <AlertDescription>{entry.note.description}</AlertDescription>
      </Alert>
    </div>
  );
}
type CaseColumn = ColumnDef<DataGridFeatures, EvaluationCase>;
function column(
  id: string,
  title: string,
  accessorFn: (item: EvaluationCase) => string | number,
  size: number,
): CaseColumn {
  return {
    id,
    accessorFn,
    size,
    header: ({ column }) => <DataGridColumnHeader column={column} title={title} visibility />,
    meta: {
      headerTitle: title,
      headerClassName: "px-2.5 h-8 py-0 text-xs font-normal text-muted-foreground border-e",
      cellClassName: "px-2.5 py-1.5 text-sm",
    },
  };
}
const primary = column("name", "Case", (item) => item.name, 300);
export const caseColumns: CaseColumn[] = [
  {
    ...primary,
    enableHiding: false,
    meta: { ...primary.meta, expandedContent: caseDetail },
    cell: ({ row }) => (
      <div className="flex items-center gap-1">
        <DataGridTableRowExpand row={row} />
        <div className="min-w-0">
          <div className="truncate font-medium">{row.original.name}</div>
          <div className="text-xs text-muted-foreground">{row.original.id}</div>
        </div>
      </div>
    ),
  },
  column("suite", "Suite", (item) => item.suite, 149),
  column("agent", "Agent", (item) => item.agent, 161),
  {
    ...column("status", "Status", (item) => item.status, 122),
    cell: ({ row: { original: item } }) => (
      <Badge
        variant={
          item.status === "Regressed"
            ? "destructive-light"
            : item.status === "Flaky"
              ? "warning-light"
              : item.status === "Improved"
                ? "success-light"
                : "secondary"
        }
      >
        {item.status}
      </Badge>
    ),
  },
  {
    ...column("impact", "Impact", (item) => item.impact, 109),
    cell: ({ row: { original: item } }) => (
      <Badge
        variant={
          item.impact === "Critical"
            ? "destructive-light"
            : item.impact === "High"
              ? "warning-light"
              : "outline"
        }
      >
        {item.impact}
      </Badge>
    ),
  },
  {
    ...column("baseline", releases[0], (item) => item.baseline, 96),
    cell: ({ row }) => row.original.baseline.toFixed(1),
  },
  {
    ...column("score", releases[1], (item) => item.score, 96),
    cell: ({ row }) => row.original.score.toFixed(1),
  },
  {
    ...column("delta", "Delta", (item) => item.score - item.baseline, 96),
    cell: ({ row: { original: item } }) => {
      const value = item.score - item.baseline;
      return (
        <Badge
          variant={
            item.status === "Flaky"
              ? "warning-light"
              : value < 0
                ? "destructive-light"
                : "success-light"
          }
        >
          {item.status === "Flaky" ? "Flaky" : (value > 0 ? "+" : "") + value.toFixed(1)}
        </Badge>
      );
    },
  },
  {
    ...column("failures", "Failures", (item) => item.failed, 105),
    cell: ({ row: { original: item } }) => item.failed + "/" + item.count,
  },
  column("first", "First Failed", (item) => item.first, 130),
  {
    ...column("reviewer", "Reviewer", (item) => item.reviewer, 156),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <InvoiceInitials name={row.original.reviewer} className="size-6" />
        {row.original.reviewer}
      </div>
    ),
  },
];
