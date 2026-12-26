import { format } from "date-fns";
import { Download, Filter } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { exportDashboard } from "./dash-shared-csv";
import ReportRangePicker from "./dash-shared-range";
import { rangeText } from "./dash-shared-range-model";
import { ordersFor, retailFirstDay, retailWindow } from "./dash-retail-model";
import { RetailQueue } from "./dash-retail-orders";
import { ChannelMix, RetailMetrics, RevenuePace } from "./dash-retail-charts";

export default function RetailDashboard({ block }: { block: BlockMeta }) {
  const [range, setRange] = useState(retailWindow);
  const [search, setSearch] = useState("");
  const [exceptions, setExceptions] = useState(false);
  const [status, setStatus] = useState("Synced at 09:20.");
  const data = useMemo(() => ordersFor(range, search, exceptions), [range, search, exceptions]);
  function exportOrders() {
    exportDashboard(
      "retail-orders",
      data.map((o) => ({
        Order: o.id,
        Date: format(o.date, "yyyy-MM-dd"),
        Customer: o.customer,
        Channel: o.channel,
        Product: o.product,
        SKU: o.sku,
        Quantity: o.qty,
        Amount: o.amount,
        Status: o.status,
        Fulfillment: o.fulfillment,
        "Fulfillment (%)": o.progress,
      })),
    );
    const message = "Exported " + data.length + (data.length === 1 ? " order." : " orders.");
    setStatus(message);
    toast.success(message);
  }
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto grid min-h-svh w-full max-w-[83rem] min-w-0 grid-cols-1 content-start gap-4 p-3 text-sm sm:p-6"
    >
      <header className="mb-1 flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-0.5 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
          <h1 className="text-sm font-semibold tracking-tight text-foreground">Retail Pulse</h1>
          <span className="hidden size-1 rounded-full bg-border sm:inline" />
          {format(retailWindow.to, "EEEE, MMM dd, yyyy")}
          <span className="hidden size-1 rounded-full bg-border sm:inline" />
          <span aria-live="polite">{status}</span>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <ReportRangePicker
            value={range}
            onChange={(value) => {
              setRange(value);
              setStatus("Showing orders from " + rangeText(value) + ".");
            }}
            initialRange={retailWindow}
            minDate={retailFirstDay}
            maxDate={retailWindow.to}
            className="w-60 min-[370px]:w-60"
          />
          <Button
            variant="outline"
            size="sm"
            aria-label="Export orders"
            onClick={exportOrders}
            disabled={!data.length}
          >
            <Download />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </header>
      <RetailMetrics />
      <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-5">
        <RevenuePace />
        <ChannelMix onChange={setStatus} />
      </div>
      <RetailQueue
        description={
          data.length + (data.length === 1 ? " order from " : " orders from ") + rangeText(range)
        }
        data={data}
        search={search}
        onSearch={setSearch}
        toolbar={
          <Button
            variant={exceptions ? "secondary" : "outline"}
            size="sm"
            aria-pressed={exceptions}
            aria-label="Exceptions"
            onClick={() => {
              setExceptions(!exceptions);
              setStatus(exceptions ? "Showing all orders." : "Showing orders that need action.");
            }}
          >
            <Filter />
            Exceptions{exceptions && <Badge variant="focus-light">{data.length}</Badge>}
          </Button>
        }
      />
    </section>
  );
}
