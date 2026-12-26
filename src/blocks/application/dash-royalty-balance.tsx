import {
  CircleDollarSign,
  CreditCard,
  Landmark,
  ListChecks,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
  FrameDescription,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { bufferLimit, currency, lanes, royaltySummary, royaltyToday } from "./dash-royalty-model";

type Action = { announce: (message: string) => void };
const summary = royaltySummary();

export function ReleaseBalance({
  announce,
  moves,
  status,
}: Action & { moves: number; status: string }) {
  const tiles = [
    [CircleDollarSign, "Live Pot", "claimable now", currency(summary.live)],
    [ShieldAlert, "Buffer", "under review", currency(summary.buffer)],
    [Landmark, "Sweep Lanes", "funds moving", lanes.length],
    [ListChecks, "Moves", "in range", moves],
  ] as const;
  return (
    <Frame role="region" aria-label="Royalty balances">
      <FramePanel className="grid min-w-0 grid-cols-1 gap-4">
        <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:justify-between">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="invert-light">Creator Finance</Badge>
              {format(royaltyToday, "EEEE, MMM dd, yyyy")}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Royalty Desk</h1>
            <p role="status" className="mt-1 text-muted-foreground">
              {status}
            </p>
          </div>
          <div className="flex flex-col gap-3 border-t pt-4 lg:flex-row lg:items-end lg:border-0 lg:pt-0">
            <div className="grid gap-1 text-muted-foreground lg:justify-items-end">
              <span className="lg:max-w-24 lg:text-end">Clear To Release</span>
              <div className="text-3xl font-semibold text-foreground">{currency(summary.live)}</div>
              <span className="lg:max-w-24 lg:text-end">{currency(summary.settling)} settling</span>
            </div>
            <div className="grid grid-cols-2 gap-2 lg:min-w-64">
              <Button
                size="sm"
                onClick={() =>
                  announce("Split preview for " + currency(summary.live) + " across three lanes.")
                }
              >
                <Send />
                Split
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => announce("Local balances are up to date.")}
              >
                <RefreshCw />
                Sync
              </Button>
            </div>
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map(([Icon, name, note, value]) => (
            <Item
              key={name}
              variant="outline"
              className="min-h-14 flex-nowrap gap-2.5 rounded-xl px-3 py-2 text-sm"
            >
              <Icon className="size-4 self-start text-muted-foreground" />
              <ItemContent className="gap-0.5 text-xs text-muted-foreground">
                <ItemTitle className="text-xs">{name}</ItemTitle>
                <ItemDescription className="text-xs">{note}</ItemDescription>
              </ItemContent>
              <span className="font-semibold tabular-nums">{value}</span>
            </Item>
          ))}
        </div>
      </FramePanel>
    </Frame>
  );
}

const laneIcons = [CreditCard, Landmark, Wallet];
export function ReleaseRoom({ announce }: Action) {
  return (
    <Frame role="region" aria-label="Release Room" className="min-w-0 lg:col-span-2">
      <FrameHeader className="flex-row items-center justify-between gap-1">
        <div>
          <FrameTitle>Release Room</FrameTitle>
          <FrameDescription>Buffer and sweep lanes</FrameDescription>
        </div>
        <Badge variant="success-light">Vault Sweep</Badge>
      </FrameHeader>
      <FramePanel>
        <div className="grid gap-2 text-xs text-muted-foreground">
          <div className="flex justify-between">
            Buffer drawn<span className="font-medium text-foreground">{summary.percent}%</span>
          </div>
          <Progress className="h-2" value={summary.percent} aria-label="Buffer drawn" />
          <div className="flex flex-wrap justify-between gap-1">
            <span>{currency(summary.burden)} held</span>
            <span>{currency(bufferLimit)} limit</span>
          </div>
        </div>
        <Button
          size="sm"
          className="mt-4 mb-5 w-full"
          variant="outline"
          onClick={() => announce("Buffer policy opened.")}
        >
          <ShieldCheck />
          Tune Buffer
        </Button>
        <div className="divide-y border-t">
          {lanes.map((lane, index) => {
            const Icon = laneIcons[index];
            return (
              <Item
                key={lane.name}
                className="min-h-[4.4rem] flex-nowrap gap-3 rounded-none border-0 px-0 py-3"
              >
                <IconTile variant="elevated">
                  <Icon />
                </IconTile>
                <ItemContent className="min-w-0 gap-0">
                  <ItemTitle>{lane.name}</ItemTitle>
                  <ItemDescription className="text-xs">
                    {lane.note} · {lane.next}
                  </ItemDescription>
                </ItemContent>
                <div className="text-end">
                  <div className="text-base font-medium">{currency(lane.balance)}</div>
                  <div className="font-mono text-xs text-muted-foreground">**** {lane.suffix}</div>
                </div>
              </Item>
            );
          })}
        </div>
      </FramePanel>
    </Frame>
  );
}
