import { format } from "date-fns";
import { Download } from "lucide-react";
import { useMemo, useState, useRef } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { Choice } from "../data/grid-advanced-shared";
import { ReuiTrend } from "../data/trend-foundation";
import { LedgerGrid } from "./dash-ledger-grid";
import { DashboardPath } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import ReportRangePicker from "./dash-shared-range";
import { rangeText, reportStart } from "./dash-shared-range-model";
import { ReleaseBalance, ReleaseRoom } from "./dash-royalty-balance";
import { royaltyColumns } from "./dash-royalty-columns";
import {
  channels,
  currency,
  filterRoyalties,
  royaltyPace,
  royaltyToday,
  royaltyWindow,
} from "./dash-royalty-model";

export default function RoyaltyDashboard({ block }: { block: BlockMeta }) {
  const [range, setRange] = useState(royaltyWindow);
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState(channels[0]);
  const [status, setStatus] = useState("Next payout closes at 4 PM.");
  const header = useRef<HTMLElement>(null);
  const portfolio = useRef<HTMLDivElement>(null);
  function announce(message: string) {
    setStatus(message);
    toast(message);
  }
  const data = useMemo(() => filterRoyalties(range, search, channel), [range, search, channel]);
  const pace = useMemo(() => royaltyPace(range), [range]);
  const columns = useMemo(() => royaltyColumns(announce), []);
  function exportReport() {
    exportDashboard(
      "royalty-report",
      data.map((row) => ({
        ID: row.id,
        Source: row.source,
        Artist: row.artist,
        Channel: row.channel,
        Amount: row.amount,
        Fee: row.fee,
        Status: row.status,
        Date: format(row.date, "yyyy-MM-dd HH:mm"),
      })),
    );
    announce("Exported " + data.length + (data.length === 1 ? " royalty." : " royalties."));
  }
  return (
    <section
      aria-label={block.name}
      ref={header}
      tabIndex={-1}
      className="reui-reference mx-auto grid min-h-svh w-full max-w-[80rem] min-w-0 grid-cols-1 content-start gap-4 p-3 text-sm outline-none sm:gap-5 sm:p-6"
    >
      <header className="mb-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <DashboardPath
          current="Payout Studio"
          links={[
            { name: "Home", go: () => header.current?.focus() },
            { name: "Finance", go: () => portfolio.current?.focus() },
          ]}
        />
        <div className="flex min-w-0 gap-2">
          <ReportRangePicker
            value={range}
            initialRange={royaltyWindow}
            minDate={reportStart}
            maxDate={royaltyToday}
            ariaLabel={"Royalty range, " + rangeText(range)}
            onChange={(value) => {
              setRange(value);
              setStatus("Showing " + rangeText(value) + ".");
            }}
          />
          <Button
            aria-label="Export royalty report"
            size="sm"
            disabled={!data.length}
            onClick={exportReport}
          >
            <Download />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </header>
      <ReleaseBalance status={status} announce={announce} moves={filterRoyalties(range).length} />
      <div
        ref={portfolio}
        tabIndex={-1}
        className="grid min-w-0 grid-cols-1 gap-4 outline-none lg:grid-cols-5"
      >
        <Frame role="region" aria-label="Royalty Pace" className="min-w-0 lg:col-span-3">
          <FrameHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <FrameTitle>Royalty Pace</FrameTitle>
              <FrameDescription>Receipts against buffer</FrameDescription>
            </div>
            <div className="flex gap-2">
              <Badge variant="success-light">
                <span className="size-2.5 rounded-full bg-emerald-500" />
                Receipts
              </Badge>
              <Badge variant="focus-light">
                <span className="size-2.5 rounded-full bg-violet-500" />
                Buffer
              </Badge>
            </div>
          </FrameHeader>
          <FramePanel className="min-w-0">
            <ReuiTrend
              key={rangeText(range)}
              label={"Royalty pace for " + rangeText(range)}
              data={pace}
              height={310}
              domain={[0, "auto"]}
              hideYAxis
              format={currency}
              series={[
                {
                  key: "receipts",
                  label: "Receipts",
                  kind: "area",
                  pattern: true,
                  color: "#10b981",
                  curve: "monotone",
                },
                {
                  key: "buffer",
                  label: "Buffer",
                  kind: "area",
                  pattern: true,
                  color: "#8b5cf6",
                  curve: "monotone",
                },
              ]}
            />
          </FramePanel>
        </Frame>
        <ReleaseRoom announce={announce} />
      </div>
      <LedgerGrid
        title="Recent Moves"
        description="Moves over $10K by source"
        data={data}
        initialSort="id"
        columns={columns}
        search={search}
        searchLabel="Search royalties"
        onSearch={setSearch}
        toolbar={
          <Choice
            value={channel}
            label="Filter royalties by channel"
            options={channels}
            onChange={setChannel}
            className="w-full sm:w-44"
          />
        }
      />
    </section>
  );
}
