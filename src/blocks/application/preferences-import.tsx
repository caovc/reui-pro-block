import { ArrowLeft, ArrowRight, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import { FieldLabel } from "@/components/ui/field";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import { AppMark } from "./preferences-apps-mark";
import {
  importPreview,
  importSources,
  selectSource,
  sourceLimit,
} from "./preferences-import-model";

type Stage = { action: "destination" | "review"; anchor: HTMLButtonElement };
const destinations = ["Project backlog", "Team review", "Support inbox"];

export default function ImportSources({ block }: BlockProps) {
  const [stage, setStage] = useState<Stage | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [destination, setDestination] = useState(destinations[0]);
  const [confirmed, setConfirmed] = useState(false);
  const [batch, setBatch] = useState<{ destination: string; tasks: string[] } | null>(null);
  const [error, setError] = useState("");
  const { sources, needsReview } = importPreview(selected);
  const close = () => setStage(null);

  function choose(service: string, checked: boolean) {
    const next = selectSource(selected, service, checked);
    if (!next) {
      const message = "Choose up to " + sourceLimit + " services. Deselect one to add another.";
      setError(message);
      toast.warning(message);
      return;
    }
    setError("");
    setSelected(next);
  }

  return (
    <section aria-label={block.name} className="reui-reference p-4 min-[384px]:p-8 md:p-16">
      <Card className="mx-auto max-w-4xl">
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            Import from other services
          </CardTitle>
          <CardDescription>
            Select up to {sourceLimit} services to copy sample tasks into {destination}. This local
            preview uses demo data.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {importSources.map(({ name, description, review }) => {
            const checked = selected.includes(name);
            return (
              <Frame
                key={name}
                className={cn(
                  "min-w-0 has-focus-visible:ring-2 has-focus-visible:ring-ring",
                  checked && "ring-2 ring-foreground",
                )}
              >
                <FramePanel className={cn("p-0", checked && "border-primary/30")}>
                  <FieldLabel className="h-full w-full cursor-pointer flex-col items-stretch gap-3 p-2.5 hover:bg-muted/50">
                    <div className="flex items-start justify-between">
                      <AppMark name={name} size="large" />
                      <Checkbox
                        aria-label={name}
                        className="size-5 rounded-full"
                        checked={checked}
                        onCheckedChange={(value) => choose(name, value === true)}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-semibold">{name}</span>
                      <Badge variant={review ? "warning-light" : "focus-light"}>
                        {review ? "2-Step Import" : "Easy Import"}
                      </Badge>
                    </div>
                    <span className="text-sm text-muted-foreground">{description}</span>
                  </FieldLabel>
                </FramePanel>
              </Frame>
            );
          })}
        </CardContent>
        <CardFooter className="flex-wrap justify-between gap-2">
          {error && (
            <p role="alert" className="w-full text-sm text-destructive">
              {error}
            </p>
          )}
          {batch && (
            <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
              <div role="status">
                <p className="font-medium">Imported to {batch.destination}</p>
                <ul className="list-inside list-disc text-muted-foreground">
                  {batch.tasks.map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              </div>
              <Button size="sm" variant="outline" type="button" onClick={() => setBatch(null)}>
                <Undo2 /> Undo import
              </Button>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={(event) => setStage({ action: "destination", anchor: event.currentTarget })}
          >
            <ArrowLeft /> Go back
          </Button>
          <Button
            type="button"
            onClick={(event) => {
              if (!selected.length) {
                setError("Select at least one service to continue.");
                return;
              }
              setError("");
              setConfirmed(false);
              setStage({ action: "review", anchor: event.currentTarget });
            }}
          >
            {selected.length > 0 && <span>({selected.length})</span>} Next step <ArrowRight />
          </Button>
        </CardFooter>
      </Card>
      {stage?.action === "destination" && (
        <DashboardDialog
          title="Import destination"
          description="Choose where to preview these sample tasks."
          returnTo={stage.anchor}
          onClose={close}
        >
          <Choice
            label="Task destination"
            value={destination}
            onChange={setDestination}
            options={destinations}
            className="w-full"
          />
          <DialogFooter>
            <Button type="button" onClick={close}>
              Choose services
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
      {stage?.action === "review" && (
        <DashboardDialog
          title="Review import"
          description={"Preview tasks for " + destination + ". No external accounts are connected."}
          returnTo={stage.anchor}
          onClose={close}
        >
          {sources.map(({ name, task }) => (
            <Item key={name} variant="muted">
              <AppMark name={name} />
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
                <ItemDescription>{task}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
          {needsReview && (
            <FieldLabel className="cursor-pointer">
              <Checkbox
                checked={confirmed}
                onCheckedChange={(value) => setConfirmed(value === true)}
              />
              Confirm the two-step sources for this demo
            </FieldLabel>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Go back
            </Button>
            <Button
              type="button"
              disabled={needsReview && !confirmed}
              onClick={() => {
                setBatch({ destination, tasks: sources.map((item) => item.task) });
                close();
              }}
            >
              Import sample tasks
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </section>
  );
}
