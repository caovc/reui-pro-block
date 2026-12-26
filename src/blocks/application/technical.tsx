import { useState } from "react";
import { Check, Plus, RefreshCw, Terminal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Person, SmallTabs, toast } from "./shared";
import type { BlockMeta } from "@/data/types";
export default function TechnicalPanel({ block }: { block: BlockMeta }) {
  const n = block.name;
  const [retry, setRetry] = useState(false);
  const [tab, setTab] = useState("Overview");
  const [operator, setOperator] = useState("equals");
  const [threshold, setThreshold] = useState("99.9");
  const [conditions, setConditions] = useState(["country"]);
  const newItem = /New/.test(n);
  if (/Deploy|Rollout/.test(n))
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">web-app-production</p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">
              main · a8f2c91 · 3 minutes ago
            </p>
          </div>
          <Badge variant="outline">
            {retry ? "Healthy" : /Failed/.test(n) ? "Failed" : "Rolling out"}
          </Badge>
        </div>
        <div className="flex items-center justify-between gap-2">
          {["Build", "Test", "Deploy", "Verify"].map((t, i) => (
            <div className="flex-1 rounded-lg border p-2 text-center" key={t}>
              {i === 2 && /Failed/.test(n) && !retry ? (
                <X className="mx-auto size-4" />
              ) : (
                <Check className="mx-auto size-4" />
              )}
              <p className="mt-2 text-[10px]">{t}</p>
            </div>
          ))}
        </div>
        {!/Failed/.test(n) && (
          <>
            <div className="flex items-center justify-between text-xs">
              <span>Canary traffic</span>
              <span>{retry ? "100" : "25"}%</span>
            </div>
            <Progress value={retry ? 100 : 25} />
          </>
        )}
        <div className="overflow-hidden rounded-lg border">
          <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-xs">
            <Terminal className="size-3" />
            Deployment logs
          </div>
          <pre className="overflow-x-auto bg-muted/20 p-4 text-[10px] leading-6">{`12:04:12  Installing dependencies…\n12:04:18  Dependencies installed successfully\n12:04:19  Running build command\n12:04:28  Build completed (9.2s)\n12:04:29  Uploading deployment artifacts\n12:04:31  ${/Failed/.test(n) && !retry ? "Error: health check timed out" : "Deployment ready"}\n12:04:32  ${retry ? "All health checks passed" : /Failed/.test(n) ? "Process exited with code 1" : "Monitoring canary metrics…"}`}</pre>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setRetry(true);
            toast.success(
              /Failed/.test(n) ? "Deployment retried successfully" : "Rollout promoted to 100%",
            );
          }}
        >
          <RefreshCw />
          {/Failed/.test(n) ? "Retry deployment" : "Promote rollout"}
        </Button>
      </div>
    );
  if (/Firewall/.test(n))
    return (
      <div className="flex flex-col gap-5">
        {/Request/.test(n) ? (
          <>
            <Badge variant="outline">Request blocked</Badge>
            <div className="grid grid-cols-2 gap-4 text-xs">
              {[
                ["IP address", "203.0.113.42"],
                ["Country", "United States"],
                ["Path", "/api/v1/auth"],
                ["Matched rule", "Rate limit protection"],
              ].map(([l, v]) => (
                <div key={l}>
                  <p className="text-muted-foreground">{l}</p>
                  <p className="mt-1 font-mono">{v}</p>
                </div>
              ))}
            </div>
            <Separator />
            <h4 className="text-xs font-medium">Decision trace</h4>
            {[
              "Request received at edge",
              "Bot score evaluated: 12 / 100",
              "Rate limit exceeded",
              "Action applied: Block",
            ].map((t, i) => (
              <div key={t} className="flex items-center gap-3 text-xs">
                <span className="flex size-5 items-center justify-center rounded-full border text-[10px]">
                  {i + 1}
                </span>
                {t}
              </div>
            ))}
          </>
        ) : (
          <>
            <Field>
              <FieldLabel>Rule name</FieldLabel>
              <Input
                defaultValue={newItem ? "" : "Block suspicious traffic"}
                placeholder="Give your rule a name"
              />
            </Field>
            <p className="text-xs font-medium">When incoming requests match…</p>
            {conditions.map((c, i) => (
              <div key={i} className="flex gap-2 rounded-lg border p-3">
                <Input aria-label="Condition field" defaultValue={c} className="w-28 text-xs" />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setOperator(operator === "equals" ? "contains" : "equals")}
                >
                  {operator}
                </Button>
                <Input aria-label="Condition value" placeholder="US" className="text-xs" />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove condition"
                  onClick={() => setConditions(conditions.filter((_, j) => i !== j))}
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => setConditions([...conditions, "path"])}
            >
              <Plus />
              Add condition
            </Button>
            <Field>
              <FieldLabel>Then take action</FieldLabel>
              <SmallTabs
                items={["Block", "Challenge", "Allow", "Log"]}
                value={tab === "Overview" ? "Block" : tab}
                onChange={setTab}
              />
            </Field>
          </>
        )}
        <div className="rounded-lg border bg-muted/20 p-4">
          <h4 className="text-xs font-medium">Recent traffic preview</h4>
          <p className="mt-2 text-2xl font-semibold">
            1,284{" "}
            <span className="text-xs font-normal text-muted-foreground">matching requests</span>
          </p>
          <div className="mt-3 flex h-12 items-end gap-1">
            {Array.from({ length: 24 }, (_, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-primary/70"
                style={{ height: `${20 + ((i * 37) % 80)}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  if (/SLO|Error Budget/.test(n))
    return (
      <div className="flex flex-col gap-5">
        {newItem ? (
          <FieldGroup>
            <Field>
              <FieldLabel>SLO name</FieldLabel>
              <Input placeholder="API availability" />
            </Field>
            <Field>
              <FieldLabel>Service level objective</FieldLabel>
              <SmallTabs
                items={["99", "99.9", "99.95", "99.99"]}
                value={threshold}
                onChange={setThreshold}
              />
            </Field>
            <Field>
              <FieldLabel>Evaluation window</FieldLabel>
              <Input defaultValue="Rolling 30 days" />
            </Field>
          </FieldGroup>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Current availability</p>
                <p className="mt-2 text-3xl font-semibold">
                  99.97<span className="text-lg">%</span>
                </p>
              </div>
              <Badge variant="outline">Meeting objective</Badge>
            </div>
            <div className="rounded-lg border p-4">
              <div className="mb-3 flex justify-between text-xs">
                <span>Error budget remaining</span>
                <span>72.4%</span>
              </div>
              <Progress value={72.4} />
              <p className="mt-3 text-[10px] text-muted-foreground">31m 16s remaining of 43m 12s</p>
            </div>
          </>
        )}
        <Card className="gap-4 shadow-none">
          <CardHeader>
            <CardTitle className="text-sm">Error budget preview</CardTitle>
            <CardDescription>Based on a {threshold}% objective</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-20 items-end gap-1.5">
              {Array.from({ length: 20 }, (_, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-primary/60"
                  style={{ height: `${95 - i * 3}%` }}
                />
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium">Fast burn alert</p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Notify when budget burns at 14.4× rate
            </p>
          </div>
          <Switch defaultChecked />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium">Slow burn alert</p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Notify when budget burns at 6× rate
            </p>
          </div>
          <Switch defaultChecked />
        </div>
        <Separator />
        <Person name="Olivia Rhye" sub="SLO owner · Platform engineering" />
      </div>
    );
  return null;
}
