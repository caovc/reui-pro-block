import { ArrowDown, ArrowUp, ChartColumn, Ellipsis, Pin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@/components/ui/item";
import type { BlockProps } from "@/data/types";
import { exportDashboard } from "./dash-shared-csv";
import { relativeChange } from "./metrics-churn-change";
import { MetricMenu } from "./metrics-gauge-menu";
import { Preferences, RemoveMetric, RestoreMetric } from "./metrics-overview-actions";
import type { MetricPreferences } from "./metrics-overview-model";

const quarter = {
  revenue: 1_184_400,
  previous: 1_350_000,
  subscription: 336,
  clients: 47,
};
const rows = [
  { label: "Avg. Subscription Value", value: "$" + quarter.subscription },
  { label: "Enterprise Clients", value: quarter.clients.toLocaleString("en-US") },
];
const loss = quarter.revenue < quarter.previous;
const Arrow = loss ? ArrowDown : ArrowUp;
type Panel = { action: "settings" | "remove"; anchor: HTMLElement | null };

export default function TotalRevenue({ block }: BlockProps) {
  const [settings, setSettings] = useState<MetricPreferences>({ name: "Total Revenue" });
  const [panel, setPanel] = useState<Panel | null>(null);
  const section = useRef<HTMLElement>(null);
  const { name, pinned, removed = false, showTrend = true } = settings;
  const previousRemoved = useRef(false);
  useEffect(() => {
    if (previousRemoved.current === removed) return;
    previousRemoved.current = removed;
    // Removal replaces the menu trigger with Undo and restoring reverses it.
    section.current?.querySelector("button")?.focus();
  }, [removed]);

  const shared = {
    settings,
    onChange: setSettings,
    returnTo: panel?.anchor ?? null,
    onClose: () => setPanel(null),
  };
  function download() {
    exportDashboard("revenue", [
      {
        Metric: name,
        Currency: "USD",
        Revenue: quarter.revenue,
        "Previous quarter": quarter.previous,
        "Avg. Subscription Value": quarter.subscription,
        "Enterprise Clients": quarter.clients,
      },
    ]);
  }

  return (
    <section ref={section} aria-label={block.name} className="p-4 min-[384px]:p-10 md:p-20">
      {removed ? (
        <div className="mx-auto max-w-md">
          <RestoreMetric settings={settings} onChange={setSettings} />
        </div>
      ) : (
        <Frame className="mx-auto max-w-md">
          <FramePanel>
            <header className="flex items-center gap-2.5 border-b pb-4">
              <IconTile variant="elevated" className="size-9">
                <ChartColumn aria-hidden="true" className="size-4 text-blue-500" />
              </IconTile>
              <h2 className="min-w-0 flex-1 font-semibold wrap-anywhere">{name}</h2>
              {pinned && <Pin className="size-3.5" role="img" aria-label="Pinned to dashboard" />}
              <MetricMenu
                label={name + " actions"}
                className="text-foreground"
                triggerIcon={Ellipsis}
                contentClassName="w-48"
                items={[
                  {
                    name: "Settings",
                    dialog: true,
                    run: (anchor) => setPanel({ action: "settings", anchor }),
                  },
                  { name: "Export Data", run: download },
                  {
                    name: pinned ? "Unpin from Dashboard" : "Pin to Dashboard",
                    run: () => setSettings({ ...settings, pinned: !pinned }),
                  },
                  {
                    name: "Remove",
                    separator: true,
                    destructive: true,
                    dialog: true,
                    run: (anchor) => setPanel({ action: "remove", anchor }),
                  },
                ]}
              />
            </header>
            <div className="mt-3 flex flex-wrap items-start gap-2.5">
              <strong className="text-3xl tracking-tight">
                $ {quarter.revenue.toLocaleString("en-US")}
              </strong>
              <span className="pt-1 text-xs font-medium text-muted-foreground">USD</span>
            </div>
            {showTrend && (
              <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
                <Badge variant={loss ? "destructive-light" : "success-light"}>
                  <Arrow aria-hidden="true" />
                  {relativeChange(quarter.revenue, quarter.previous)}
                </Badge>
                {loss ? "decreased" : "increased"} from last quarter
              </p>
            )}
            <ItemGroup aria-label="Subscription metrics" className="mt-8 gap-1">
              {rows.map(({ label, value }) => (
                <Item key={label} role="listitem" variant="muted" className="p-2.5">
                  <ItemContent>
                    <ItemTitle className="line-clamp-none font-normal">{label}:</ItemTitle>
                  </ItemContent>
                  <ItemActions className="text-base font-semibold">{value}</ItemActions>
                </Item>
              ))}
            </ItemGroup>
          </FramePanel>
        </Frame>
      )}
      {panel?.action === "settings" && <Preferences taken={[]} {...shared} />}
      {panel?.action === "remove" && <RemoveMetric {...shared} />}
    </section>
  );
}
