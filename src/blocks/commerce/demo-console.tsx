import { useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  Layers,
  ShieldCheck,
  Zap,
  Bell,
  Search,
  CircleDot,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { useNestedDialogEscape } from "../application/nested-dialog-escape";
import { Brand } from "./shared";

export function DemoConsole({
  initial = "Overview",
  kind = "revenue",
}: {
  initial?: string;
  kind?: string;
}) {
  const [view, setView] = useState(initial),
    [range, setRange] = useState("Week"),
    [selected, setSelected] = useState<string | null>(null);
  const views = ["Overview", "Activity", "People", "Security"];
  return (
    <div className="overflow-hidden rounded-xl border bg-background text-foreground shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <Brand label="ACME" />
        <div className="flex items-center gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Search console"
            onClick={() =>
              setSelected("Search projects, teammates, and activity in this demo console.")
            }
          >
            <Search />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Console notifications"
            onClick={() => setSelected("You’re all caught up. Your workspace is running smoothly.")}
          >
            <Bell />
          </Button>
          <span className="flex size-6 items-center justify-center rounded-full bg-muted text-[9px]">
            AM
          </span>
        </div>
      </div>
      <div className="flex">
        <div className="hidden w-36 shrink-0 flex-col gap-1 border-r p-3 sm:flex">
          <p className="mb-3 text-[10px] text-muted-foreground">WORKSPACE</p>
          {views.map((t, j) => (
            <Button
              variant={view === t ? "secondary" : "ghost"}
              size="sm"
              className="justify-start text-xs"
              key={t}
              onClick={() => setView(t)}
            >
              {j === 0 ? (
                <Layers data-icon="inline-start" />
              ) : j === 1 ? (
                <Zap data-icon="inline-start" />
              ) : j === 2 ? (
                <CircleDot data-icon="inline-start" />
              ) : (
                <ShieldCheck data-icon="inline-start" />
              )}
              {t}
            </Button>
          ))}
          <div className="mt-10 rounded-md border p-2.5 text-[10px] leading-4 text-muted-foreground">
            Everything in one place.
            <div className="mt-2 flex h-1 gap-0.5">
              <span className="w-2/3 rounded bg-foreground" />
              <span className="flex-1 rounded bg-muted" />
            </div>
          </div>
        </div>
        <div className="min-w-0 flex-1 p-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">
                {view === "Overview"
                  ? kind === "security"
                    ? "Security overview"
                    : kind === "people"
                      ? "People & coverage"
                      : "Workspace overview"
                  : view}
              </h3>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                A clear view of what matters.
              </p>
            </div>
            <ToggleGroup
              type="single"
              value={range}
              onValueChange={(v) => v && setRange(v)}
              size="sm"
            >
              <ToggleGroupItem value="Week" className="text-[10px]">
                Week
              </ToggleGroupItem>
              <ToggleGroupItem value="Month" className="text-[10px]">
                Month
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(view === "Security" || kind === "security"
              ? [
                  ["Protected", "98.8%"],
                  ["Active alerts", "03"],
                  ["Resolved", "128"],
                ]
              : view === "People" || kind === "people"
                ? [
                    ["Team members", "48"],
                    ["Active now", "32"],
                    ["Coverage", "96%"],
                  ]
                : [
                    ["Revenue", range === "Week" ? "$24,800" : "$98,450"],
                    ["Active users", "2,840"],
                    ["Growth", "+18.6%"],
                  ]
            ).map(([a, b]) => (
              <div className="rounded-lg border p-3" key={a}>
                <p className="text-[9px] text-muted-foreground">{a}</p>
                <p className="mt-2 text-base font-semibold tracking-tight">{b}</p>
                <p className="mt-1 text-[9px] text-emerald-600">↗ 12.8% vs previous</p>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border p-3">
            <div className="mb-4 flex justify-between text-[10px]">
              <span className="font-medium">
                {view === "Activity" ? "Activity over time" : "Performance over time"}
              </span>
              <span className="text-muted-foreground">Current period</span>
            </div>
            <div className="flex h-28 items-end gap-1.5 border-b pb-1">
              {[28, 35, 32, 48, 41, 55, 47, 64, 58, 75, 61, 82, 71, 88, 78, 95, 81, 92].map(
                (n, j) => (
                  <button
                    title={`Period ${j + 1}: ${n}`}
                    aria-label={`Period ${j + 1}, ${n} events`}
                    key={j}
                    onClick={() => setSelected(`Period ${j + 1}: ${n} events recorded.`)}
                    style={{ height: `${range === "Week" ? n : 100 - n / 2}%` }}
                    className="min-w-0 flex-1 rounded-t-sm bg-primary/70 transition-all hover:bg-primary focus:bg-primary"
                  />
                ),
              )}
            </div>
            <div className="mt-2 flex justify-between text-[9px] text-muted-foreground">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>
          </div>
          <div className="mt-3 rounded-lg border">
            <div className="border-b px-3 py-2 text-[10px] font-medium">Recent activity</div>
            {["Design system update", "New workspace created", "Production deployment"].map(
              (t, j) => (
                <button
                  onClick={() =>
                    setSelected(`${t}: completed successfully. Updated ${j + 1} hours ago.`)
                  }
                  className="flex w-full items-center gap-2 border-b px-3 py-2 text-left text-[10px] last:border-0 hover:bg-muted/50"
                  key={t}
                >
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  <span className="flex-1">{t}</span>
                  <Badge variant="secondary" className="text-[8px]">
                    Complete
                  </Badge>
                  <ChevronRight className="size-3 text-muted-foreground" />
                </button>
              ),
            )}
          </div>
          {selected && (
            <div
              className="mt-3 flex items-center justify-between rounded-md bg-muted p-2 text-[10px]"
              role="status"
            >
              {selected}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setSelected(null)}
                aria-label="Dismiss console message"
              >
                ×
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
export function ActionDialog({
  open,
  onOpenChange,
  returnTo,
  title = "Start your next chapter",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnTo?: HTMLElement | null;
  title?: string;
}) {
  const nested = open && Boolean(returnTo?.closest('[role="dialog"]'));
  const requestId = useNestedDialogEscape(nested, () => onOpenChange(false));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-nested-dialog={nested ? requestId : undefined}
        onCloseAutoFocus={
          returnTo
            ? (event) => {
                if (!returnTo.isConnected) return;
                event.preventDefault();
                returnTo.focus({ preventScroll: true });
              }
            : undefined
        }
      >
        <ActionRequest title={title} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// State belongs to the mounted form, so reopening the dialog starts a fresh request.
function ActionRequest({ title, close }: { title: string; close: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <>
      {" "}
      <DialogHeader>
        <DialogTitle>{done ? "You’re ready to get started." : title}</DialogTitle>
        <DialogDescription className="sr-only">
          {done
            ? "Your request is saved only in this preview."
            : "Use example details for this local demo. No email will be sent."}
        </DialogDescription>
      </DialogHeader>
      {done ? (
        <>
          <p className="text-sm leading-6 text-muted-foreground">
            Your demo request is saved in this preview. Explore the blocks and copy the source to
            make it yours.
          </p>
          <Button onClick={close}>Keep exploring</Button>
        </>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setDone(true);
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="action-name">Your name</FieldLabel>
              <Input required id="action-name" placeholder="Alex Morgan" />
            </Field>
            <Field>
              <FieldLabel htmlFor="action-email">Work email</FieldLabel>
              <Input id="action-email" type="email" required placeholder="alex@company.com" />
            </Field>
          </FieldGroup>
          <Button type="submit">
            Continue
            <ArrowRight data-icon="inline-end" />
          </Button>
          <p className="text-xs text-muted-foreground">A local demo. No email will be sent.</p>
        </form>
      )}
    </>
  );
}
