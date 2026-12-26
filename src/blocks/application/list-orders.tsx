import { ArrowUpRight, ChartColumn, ReceiptText, ShoppingCart, Wallet } from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import "./dialog-variants/first-run/first-run.css";
import { Delta, ListSurface } from "./list-shared";

const metrics = [
  {
    label: "Total Orders",
    value: "1,246",
    unit: "",
    change: 23.08,
    icon: ShoppingCart,
    detail: "1,208 delivered orders and 38 orders still in transit.",
  },
  {
    label: "Net Spend",
    value: "$89.3",
    unit: "k",
    change: 3.82,
    icon: Wallet,
    detail: "$91,400 in purchases less $2,100 in credits and refunds.",
  },
  {
    label: "Avg. Basket Value",
    value: "$68.1",
    unit: "",
    change: -0.39,
    icon: ReceiptText,
    detail: "Average item total before delivery charges and tax.",
  },
  {
    label: "Account Balance",
    value: "$2.3",
    unit: "k",
    change: 1.04,
    icon: ChartColumn,
    detail: "$2,300 in credit remains available after the latest order.",
  },
];

function OrderMetric({ metric }: { metric: (typeof metrics)[number] }) {
  return (
    <Item role="listitem" className="flex-nowrap gap-2 rounded-none border-0 px-4 py-4">
      <ItemMedia>
        <IconTile variant="elevated">
          <metric.icon />
        </IconTile>
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0">
        <ItemTitle className="flex-wrap gap-1.5">
          <span className="text-xl leading-6 font-semibold tabular-nums">
            {metric.value}
            {metric.unit && <span className="ml-1 text-muted-foreground/60">{metric.unit}</span>}
          </span>
          <Delta value={metric.change} />
        </ItemTitle>
        <ItemDescription className="text-xs">{metric.label}</ItemDescription>
      </ItemContent>
      <ItemActions className="shrink-0">
        <Dialog>
          <DialogTrigger asChild>
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label={"Open " + metric.label + " details"}
            >
              <ArrowUpRight />
            </Button>
          </DialogTrigger>
          <DialogSurface
            id={1}
            title={metric.label}
            description="Last 30 days compared to the previous 30 days. Sample orders."
            footer={
              <DialogClose asChild>
                <Button type="button">Done</Button>
              </DialogClose>
            }
          >
            <div className="flex items-center gap-2">
              <strong className="text-xl tabular-nums">
                {metric.value}
                {metric.unit}
              </strong>
              <Delta value={metric.change} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{metric.detail}</p>
          </DialogSurface>
        </Dialog>
      </ItemActions>
    </Item>
  );
}
export default function OrderMetrics() {
  return (
    <ListSurface title="Order KPI List">
      <Frame>
        <FramePanel fit className="p-0">
          <ItemGroup className="gap-0">
            {metrics.map((metric, index) => (
              <div key={metric.label}>
                {index > 0 && <ItemSeparator className="my-0" />}
                <OrderMetric metric={metric} />
              </div>
            ))}
          </ItemGroup>
        </FramePanel>
      </Frame>
    </ListSurface>
  );
}
