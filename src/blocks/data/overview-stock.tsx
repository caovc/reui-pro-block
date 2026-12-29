import type { ReactNode } from "react";
import { CalendarDays, ArrowDown, ArrowUp, ReceiptText, Undo2 } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { FrameHeader, FrameTitle, FrameDescription } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";
import { periods, type OverviewStat, type Period } from "./overview-stock-model";
import type { StockOverview } from "./overview-stock-state";
export type { StockOverview };
export function OverviewHeader({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2 px-4 py-2.5">
      <div className="min-w-0 flex-1 basis-32 space-y-0.5">
        <FrameTitle className="text-base font-semibold tracking-tight">{title}</FrameTitle>
        <FrameDescription className="text-xs">{detail}</FrameDescription>
      </div>
      {children}
    </FrameHeader>
  );
}
export function Comparison({ period }: { period: Period }) {
  return (
    <>
      {period === "Last 30 days"
        ? "last month"
        : period === "Last 7 days"
          ? "last week"
          : "last quarter"}
    </>
  );
}
export function MovementBadge({ stat }: { stat: OverviewStat }) {
  const Trend = stat.delta >= 0 ? ArrowUp : ArrowDown;
  return (
    <Badge className="gap-1" variant={stat.good ? "success-light" : "destructive-light"}>
      <Trend />
      {Math.abs(stat.delta)}%
    </Badge>
  );
}
export function PeriodPicker({ stock }: { stock: StockOverview }) {
  return (
    <Select
      value={stock.period}
      onValueChange={(val) => {
        const period = periods.find((item) => item === val);
        if (period) stock.setPeriod(period);
      }}
    >
      <SelectTrigger
        size="sm"
        aria-label="Report period"
        className={stock.shop ? "gap-1 px-2" : "min-w-36 max-[360px]:min-w-0"}
      >
        <CalendarDays />
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="reui-reference">
        {periods.map((item) => (
          <SelectItem key={item} value={item}>
            {item}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function ActivityTools({ stock }: { stock: StockOverview }) {
  return (
    (stock.canUndo || stock.book.drafts.length > 0) && (
      <div className="flex flex-wrap justify-end gap-2">
        {stock.book.drafts.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            aria-label="Purchase drafts"
            onClick={(event) => stock.request("drafts", [], event.currentTarget)}
          >
            <ReceiptText />
            Purchase drafts ({stock.book.drafts.length})
          </Button>
        )}
        {stock.canUndo && (
          <Button
            variant="outline"
            size="sm"
            aria-label="Undo inventory change"
            onClick={() => {
              stock.undo();
              stock.filterCategory("");
              stock.fallback.current?.focus();
            }}
          >
            <Undo2 />
            Undo
          </Button>
        )}
      </div>
    )
  );
}
