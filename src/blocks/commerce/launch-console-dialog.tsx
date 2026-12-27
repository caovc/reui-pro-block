import { useState, type ReactElement } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DemoConsole } from "./demo-console";
import "./callout-agency.css";

export type ConsoleView =
  | "analytics"
  | "staffing"
  | "people"
  | "security"
  | "overview"
  | "components"
  | "installation"
  | "connections";

export function LaunchZoom({
  view = "analytics",
  onOpenChange,
  trigger,
}: {
  view?: ConsoleView;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactElement;
}) {
  const [panel, setPanel] = useState("Overview");
  const kind =
    view === "staffing" || view === "people"
      ? "people"
      : view === "security"
        ? "security"
        : "revenue";
  return (
    <Dialog onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="ghost"
            aria-label="Open interactive console"
            className="absolute inset-0 z-10 size-full cursor-zoom-in rounded-[inherit] hover:bg-black/5 focus-visible:ring-inset"
          >
            <span className="inline-flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-foreground opacity-0 shadow-sm transition-opacity group-hover/button:opacity-100 group-focus-visible/button:opacity-100">
              <Maximize2 />
              Open interactive console
            </span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[90dvh] min-w-0 overflow-auto sm:max-w-4xl">
        <DialogHeader className="pe-6">
          <DialogTitle>Interactive console</DialogTitle>
          <DialogDescription>
            Switch views or inspect a period in this local demo.
          </DialogDescription>
        </DialogHeader>
        <ToggleGroup
          className="grid w-full grid-cols-2 sm:hidden"
          type="single"
          value={panel}
          onValueChange={(next) => {
            if (next) setPanel(next);
          }}
          aria-label="Console view"
        >
          {["Overview", "Activity", "People", "Security"].map((name) => (
            <ToggleGroupItem key={name} value={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="callout-console min-w-0">
          <DemoConsole key={panel} initial={panel} kind={kind} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
