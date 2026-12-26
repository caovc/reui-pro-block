import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bolt,
  CircleDollarSign,
  Download,
  ExternalLink,
  Layers2,
  ShoppingCart,
  Store,
  Triangle,
  TrendingUp,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { usd, type Period } from "./list-model";
import { ListSurface, ListHeader, PeriodTabs } from "./list-shared";

const activity = [
  { id: 109, title: "Ethereum Gain", date: "May 12, 2026", value: 1980 },
  { id: 108, title: "Bitcoin Sold", date: "May 11, 2026", value: -2450 },
  { id: 107, title: "USDT Deposit", date: "May 9, 2026", value: 3200 },
  { id: 106, title: "Staking Reward", date: "May 8, 2026", value: 126 },
  { id: 105, title: "Solana Purchase", date: "May 6, 2026", value: -750 },
];

function CryptoActivity() {
  return (
    <Frame>
      <FramePanel fit className="p-0">
        <ItemGroup aria-label="Activity" className="gap-0 divide-y">
          {activity.map(({ id, title, date, value }) => (
            <Item
              role="listitem"
              className="flex-nowrap gap-2 rounded-none border-0 px-4 py-3.5"
              key={id}
            >
              <ItemMedia>
                <IconTile
                  variant="elevated"
                  className={
                    value > 0
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                  }
                >
                  {value > 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                </IconTile>
              </ItemMedia>
              <ItemContent className="min-w-0 gap-0">
                <ItemTitle className="max-w-full">{title}</ItemTitle>
                <ItemDescription className="text-xs">{date}</ItemDescription>
              </ItemContent>
              <span
                className={cn(
                  "shrink-0 text-lg leading-6 tabular-nums max-[380px]:text-base",
                  value > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-destructive",
                )}
              >
                {value > 0 ? "+ " : "− "}
                {usd(Math.abs(value))}
              </span>
            </Item>
          ))}
        </ItemGroup>
      </FramePanel>
    </Frame>
  );
}

type Entry = {
  id: string;
  title: string;
  icon: LucideIcon;
  color: string;
  detail: string;
  value: number;
  unit?: string;
  decimals?: number;
  swapped?: number;
  failed?: boolean;
};

function transfers(weekly: boolean): Entry[] {
  return [
    {
      id: "inbound",
      title: "Received",
      detail: weekly ? "From: Birch vault" : "From: Lake vault",
      icon: Triangle,
      color: "bg-teal-700",
      value: weekly ? 8.491 : 68.402,
      unit: "AVAX",
      decimals: 4,
    },
    {
      id: "outbound",
      title: "Sent",
      detail: weekly ? "To: Team vault" : "To: Studio vault",
      icon: CircleDollarSign,
      color: "bg-orange-500",
      value: weekly ? -0.342 : -3.214,
      unit: "BTC",
      decimals: 3,
    },
    {
      id: "swap",
      title: "Swapped",
      detail: "On: Cedar Pool",
      icon: Layers2,
      color: "bg-violet-600",
      value: weekly ? 42.8 : 392.4,
      unit: "MATIC",
      decimals: 1,
      swapped: weekly ? 280 : 2400,
    },
    {
      id: "rejected",
      title: "Failed",
      detail: "To: Relay vault",
      icon: WalletCards,
      color: "bg-indigo-600",
      value: weekly ? -1.24 : -7.86,
      unit: "ETH",
      decimals: 2,
      failed: true,
    },
    {
      id: "rebate",
      title: "Received",
      detail: "From: Granite vault",
      icon: Triangle,
      color: "bg-teal-700",
      value: weekly ? 1.102 : 44.145,
      unit: "AVAX",
      decimals: 4,
    },
    {
      id: "retained",
      title: "Sent",
      detail: "To: Reserve",
      icon: CircleDollarSign,
      color: "bg-orange-500",
      value: weekly ? -90 : -450,
      unit: "USDT",
      decimals: 2,
    },
  ];
}

function spending(weekly: boolean): Entry[] {
  return [
    {
      id: "deposit",
      title: "One-time Deposit",
      detail: weekly ? "June 16" : "March 4",
      value: weekly ? 3100 : 18750,
      icon: Download,
      color: "bg-emerald-600",
    },
    {
      id: "grocery",
      title: "Grocery Shopping",
      detail: weekly ? "June 14" : "Quarterly total",
      value: weekly ? -312.4 : -4920,
      icon: ShoppingCart,
      color: "bg-violet-600",
    },
    {
      id: "energy",
      title: "Electricity Bill",
      detail: weekly ? "June 12" : "Year to date",
      value: weekly ? -84.2 : -1010.4,
      icon: Bolt,
      color: "bg-orange-500",
    },
    {
      id: "cafe",
      title: "Dining Out",
      detail: weekly ? "June 11" : "Year to date",
      value: weekly ? -189 : -2340.88,
      icon: Store,
      color: "bg-blue-600",
    },
    {
      id: "interest",
      title: "Interest Payout",
      detail: weekly ? "June 9" : "Since opening",
      value: weekly ? 28.9 : 320.84,
      icon: TrendingUp,
      color: "bg-zinc-700",
    },
    {
      id: "credit",
      title: "Travel Credit",
      detail: weekly ? "June 9" : "Year to date",
      value: weekly ? 30 : 280,
      icon: WalletCards,
      color: "bg-sky-600",
    },
    {
      id: "market",
      title: "Farmers Market",
      detail: weekly ? "June 9" : "Year to date",
      value: weekly ? -24 : -105,
      icon: ShoppingCart,
      color: "bg-fuchsia-700",
    },
  ];
}

function TransferRows({ rows }: { rows: Entry[] }) {
  return (
    <ItemGroup className="gap-0 divide-y divide-dashed">
      {rows.map(
        ({ id, title, detail, icon: Icon, color, value, unit, decimals, swapped, failed }) => (
          <Item
            key={id}
            role="listitem"
            className="flex-nowrap gap-2 rounded-none border-0 px-0 py-3.5 first:pt-0 last:pb-0"
          >
            <ItemMedia>
              <IconTile
                variant={unit ? "elevated" : "solid"}
                className={cn("text-white", unit ? "bg-zinc-950" : "size-11", !unit && color)}
              >
                {unit ? (
                  <span className={cn("rounded-full p-1", color)}>
                    <Icon className="size-3.5" />
                  </span>
                ) : (
                  <Icon />
                )}
              </IconTile>
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0">
              <ItemTitle
                className={cn(
                  "max-w-full text-base font-medium break-words max-[380px]:text-sm",
                  failed && "text-destructive",
                )}
              >
                {title}
              </ItemTitle>
              <ItemDescription className="line-clamp-none text-sm wrap-anywhere max-[380px]:text-xs">
                {detail}
              </ItemDescription>
            </ItemContent>
            <div className="shrink-0 text-right text-base font-medium tabular-nums max-[430px]:text-sm max-[355px]:text-xs">
              <p
                className={
                  value > 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : unit
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-destructive"
                }
              >
                {value > 0 ? "+ " : "− "}
                {unit ? Math.abs(value).toFixed(decimals) + " " + unit : usd(Math.abs(value), true)}
              </p>
              {swapped && (
                <p className="text-amber-700 dark:text-amber-400">− {usd(swapped, true)} USDT</p>
              )}
            </div>
          </Item>
        ),
      )}
    </ItemGroup>
  );
}

function Transactions({ wallet }: { wallet: boolean }) {
  const [period, setPeriod] = useState<Period>("weekly");
  const [expanded, setExpanded] = useState(false);
  return (
    <Tabs
      value={period}
      onValueChange={(value) => {
        if (value === "weekly" || value === "all") {
          setPeriod(value);
          setExpanded(false);
        }
      }}
    >
      <Frame stacked>
        <ListHeader title="Transactions">
          <PeriodTabs label="Transaction period" />
        </ListHeader>
        <FramePanel className="p-4">
          {(["weekly", "all"] as const).map((key) => {
            const rows = wallet ? transfers(key === "weekly") : spending(key === "weekly");
            return (
              <TabsContent key={key} value={key} className="m-0 min-w-0">
                <TransferRows rows={expanded ? rows : rows.slice(0, wallet ? 4 : 5)} />
              </TabsContent>
            );
          })}
        </FramePanel>
        <FramePanel fit className="p-3.5">
          <Button
            className="w-full"
            type="button"
            variant="outline"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <ExternalLink />
            {expanded ? "Show Less" : wallet ? "View All" : "View More"}
          </Button>
        </FramePanel>
      </Frame>
    </Tabs>
  );
}

export default function TransactionList({ block }: BlockProps) {
  const activityOnly = block.id === "list-5";
  return (
    <ListSurface title={block.name} width={activityOnly ? "max-w-[26rem]" : "max-w-md"}>
      {activityOnly ? <CryptoActivity /> : <Transactions wallet={block.id === "list-6"} />}
    </ListSurface>
  );
}
