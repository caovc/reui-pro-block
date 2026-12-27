// ReUI c-card-1 and c-item-1. The tier split reuses the existing stacked
// c-chart-12 adapter so both the chart label and legend follow the report.
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DialogFooter } from "@/components/ui/dialog";
import { Item, ItemActions, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { Choice } from "../data/grid-advanced-shared";
import { HealthSegments } from "../data/sparkline-primitives";
import { DashboardDialog } from "./dash-shared";
import {
  periods,
  subscriptionReports,
  tierParts,
  type Period,
  type Renewal,
} from "./metrics-renewals-model";
import { Hint } from "./wizard-billing-fields";

type Review = { account: Renewal; anchor: HTMLElement };

export default function SubscriptionAlerts({ block }: BlockProps) {
  const [period, setPeriod] = useState<Period>("This Month");
  const [renewed, setRenewed] = useState<string[]>([]);
  const [review, setReview] = useState<Review | null>(null);
  const report = subscriptionReports[period];
  const parts = tierParts(report.tiers);
  const close = () => setReview(null);
  const key = (account: Renewal) => period + " · " + account.company;
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto p-10 max-[380px]:px-4 lg:p-20"
    >
      <Card className="mx-auto w-full max-w-md gap-8">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Subscription Alerts</CardTitle>
          <Choice
            label="Subscription period"
            value={period}
            options={[...periods]}
            onChange={(next) => setPeriod(next as Period)}
            className="min-w-[7.25rem]"
          />
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-2.5">
            {[
              { label: "Total revenue", value: "$" + report.revenue.toLocaleString("en-US") },
              { label: "Subscriptions", value: report.subscriptions },
            ].map((row) => (
              <div key={row.label}>
                <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {row.label}
                </dt>
                <dd className="mt-1.5 text-2xl font-bold max-[440px]:text-[clamp(1.1rem,5.85vw,1.5rem)]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 overflow-hidden rounded-full [&_.recharts-rectangle]:stroke-card [&_.recharts-rectangle]:stroke-2">
            <HealthSegments
              parts={parts}
              height={10}
              label={parts.map((part) => part.label + " " + part.value + "%").join(", ")}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
            {parts.map((part) => (
              <span key={part.label} className={cn("inline-flex items-center gap-1", part.text)}>
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ background: part.color }}
                />
                {part.label}
                {part.label === "Enterprise" && (
                  <TooltipProvider>
                    <Hint
                      name="About Enterprise plans"
                      detail="Enterprise plans are custom contracts with premium support."
                    />
                  </TooltipProvider>
                )}
              </span>
            ))}
          </div>
          <h2 className="mt-6 mb-2.5 text-sm tracking-wide text-muted-foreground">Expiring Soon</h2>
          <ItemGroup aria-label="Renewal reminders">
            {report.accounts.map((account) => {
              const complete = renewed.includes(key(account));
              return (
                <Item
                  role="listitem"
                  key={key(account)}
                  variant="muted"
                  size="xs"
                  className="gap-1.5 border-border/40 px-3 py-2"
                >
                  <ItemTitle className="flex-wrap gap-2">
                    {account.company}
                    <Badge variant={account.plan === "Enterprise" ? "info-light" : "success-light"}>
                      {account.plan}
                    </Badge>
                  </ItemTitle>
                  <ItemActions className="ms-auto gap-2 text-xs">
                    <span className="text-muted-foreground">
                      {complete ? (
                        "Renewed"
                      ) : (
                        <>
                          in <span className="font-semibold text-foreground">{account.days}d</span>
                        </>
                      )}
                    </span>
                    <Separator
                      orientation="vertical"
                      className="data-vertical:h-3 data-vertical:self-center"
                    />
                    <Button
                      type="button"
                      size="xs"
                      variant="link"
                      className="px-0"
                      aria-label={(complete ? "Undo renewal for " : "Renew ") + account.company}
                      onClick={(event) => {
                        if (complete)
                          setRenewed((previous) =>
                            previous.filter((value) => value !== key(account)),
                          );
                        else setReview({ account, anchor: event.currentTarget });
                      }}
                    >
                      {complete ? "Undo" : "Renew"}
                    </Button>
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
        </CardContent>
      </Card>
      {review && (
        <DashboardDialog
          title={"Renew " + review.account.company + "?"}
          description="This preview updates the reminder locally. It does not charge or contact the account."
          returnTo={review.anchor}
          onClose={close}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <Badge variant="secondary">{review.account.plan}</Badge>Expires in {review.account.days}{" "}
            {review.account.days === 1 ? "day" : "days"}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setRenewed((previous) => [...previous, key(review.account)]);
                close();
              }}
            >
              Confirm renewal
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </section>
  );
}
