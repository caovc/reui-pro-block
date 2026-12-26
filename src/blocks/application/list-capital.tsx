import { useState } from "react";
import { CircleHelp } from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { funds, fundRanking, fundRanges, usd, type FundRange } from "./list-model";
import { InitialTile, ListSurface, PeriodTabs } from "./list-shared";

function Leaderboard() {
  const [range, setRange] = useState<FundRange>("Top 3 Funds");
  return (
    <Frame dense stacked>
      <FramePanel fit className="flex flex-wrap items-center justify-between gap-2 p-3">
        <h2 className="text-base font-medium">Capital Inflows</h2>
        <Select
          value={range}
          onValueChange={(value) => {
            const found = fundRanges.find((label) => label === value);
            if (found) setRange(found);
          }}
        >
          <SelectTrigger size="sm" aria-label="Filter funds shown" className="text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="reui-reference" position="popper" align="end">
            {fundRanges.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FramePanel>
      <FramePanel className="p-3.5">
        <ItemGroup className="gap-0 divide-y" aria-label="Ranked funds">
          {fundRanking(range).map(({ name, value, color }) => (
            <Item
              role="listitem"
              key={name}
              className="flex-nowrap gap-2 rounded-none border-0 px-0 py-2.5 first:pt-0 last:pb-0"
            >
              <ItemMedia>
                <InitialTile name={name} color={color} small />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="text-base break-words max-[389px]:text-sm">{name}</ItemTitle>
              </ItemContent>
              <div className="shrink-0 text-right">
                <div className="text-xs text-muted-foreground">Capital In</div>
                <div className="font-medium tabular-nums">{usd(value)}</div>
              </div>
            </Item>
          ))}
        </ItemGroup>
      </FramePanel>
    </Frame>
  );
}

const periods = [
  {
    id: "weekly",
    amounts: [
      { fund: funds[0], amount: 7.6 },
      { fund: funds[1], amount: 3.4 },
      { fund: funds[2], amount: 1.2 },
    ],
    total: 16,
  },
  {
    id: "all",
    amounts: [
      { fund: funds[0], amount: 42.8 },
      { fund: funds[1], amount: 31.6 },
      { fund: funds[2], amount: 18.4 },
    ],
    total: 110,
  },
] as const;

function Inflows() {
  return (
    <Tabs defaultValue="weekly">
      <Frame>
        <FramePanel fit className="p-4">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <h2 className="text-base font-medium">Capital Inflows</h2>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    className="size-5 text-muted-foreground"
                    aria-label="Capital Inflows info"
                  >
                    <CircleHelp />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-56">
                  Top three funds as a share of all sample deposits for this period.
                </TooltipContent>
              </Tooltip>
            </div>
            <PeriodTabs label="Deposit period" />
          </div>
          {periods.map(({ id, amounts, total }) => (
            <TabsContent key={id} value={id} className="m-0 min-w-0">
              <ol className="divide-y">
                {amounts.map(({ amount, fund: { name, color } }) => {
                  return (
                    <li key={name} className="flex items-center gap-2 py-3.5">
                      <span
                        aria-hidden="true"
                        className={
                          "grid size-5 shrink-0 place-items-center rounded-full text-xs font-medium text-white " +
                          color
                        }
                      >
                        {name[0]}
                      </span>
                      <span className="min-w-0 flex-1 font-medium">{name}</span>
                      <span className="shrink-0 font-medium tabular-nums">
                        ${amount.toFixed(1)}M
                      </span>
                      <span className="w-9 text-right text-muted-foreground tabular-nums">
                        {Math.round((amount * 100) / total)}%
                      </span>
                    </li>
                  );
                })}
              </ol>
            </TabsContent>
          ))}
        </FramePanel>
      </Frame>
    </Tabs>
  );
}

export default function CapitalList({ block }: BlockProps) {
  const ranked = block.id === "list-2";
  return (
    <ListSurface title={block.name} width={ranked ? "max-w-sm" : "max-w-md"}>
      {ranked ? <Leaderboard /> : <Inflows />}
    </ListSurface>
  );
}
