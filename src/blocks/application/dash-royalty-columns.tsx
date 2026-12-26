import { format } from "date-fns";
import { Ellipsis } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ledgerField, type LedgerColumn } from "./dash-ledger-fields";
import { channelLabels, currency, type Movement } from "./dash-royalty-model";

const states = {
  Pending: ["warning-light", "bg-amber-500"],
  Cleared: ["success-light", "bg-emerald-500"],
  "In Review": ["focus-light", "bg-violet-500"],
  Flagged: ["destructive-light", "bg-rose-500"],
} as const;
const field = ledgerField<Movement>;

export function royaltyColumns(announce: (message: string) => void): LedgerColumn<Movement>[] {
  function view(row: Movement) {
    announce(row.id + " · " + row.source + " · " + currency(row.amount - row.fee) + " after fees.");
  }
  return [
    field("id", "Royalty ID", 158, (row) => (
      <button
        className="cursor-pointer font-medium hover:underline"
        type="button"
        aria-label={"View royalty " + row.id}
        onClick={() => view(row)}
      >
        {row.id}
      </button>
    )),
    field("source", "Source", 264, (row) => (
      <div className="min-w-40">
        <button
          type="button"
          className="cursor-pointer font-medium hover:underline"
          onClick={() => announce(row.artist + " · " + row.source + " via " + row.channel + ".")}
        >
          {row.source}
        </button>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {row.artist}
          <span className="size-1 rounded-full bg-border" />
          {channelLabels[row.channel]}
        </div>
      </div>
    )),
    field("amount", "Amount", 160, (row) => (
      <div>
        <div className="font-medium">{currency(row.amount)}</div>
        <div className="text-xs text-muted-foreground">{currency(row.fee)} fee</div>
      </div>
    )),
    field("status", "Status", 146, (row) => (
      <Badge variant={states[row.status][0]}>
        <span className={"size-1.5 rounded-full " + states[row.status][1]} />
        {row.status}
      </Badge>
    )),
    field("date", "Date", 150, (row) => (
      <div>
        <div>{format(row.date, "MMM dd, yyyy")}</div>
        <div className="text-xs text-muted-foreground">{format(row.date, "hh:mm a")}</div>
      </div>
    )),
    {
      id: "actions",
      header: () => null,
      size: 70,
      enableSorting: false,
      cell: ({ row: { original: row } }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={"Actions for royalty " + row.id}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="reui-reference w-44">
            <DropdownMenuItem onSelect={() => view(row)}>View details</DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                announce("Receipt preview for " + row.id + " · " + currency(row.amount) + ".")
              }
            >
              View receipt
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => announce(row.id + " marked for local review.")}>
              Request review
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];
}
