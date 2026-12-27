import { useId, useState, type ReactElement } from "react";
import { ArrowUpRight, BookOpen, Box, LayoutGrid, Sparkles } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import "../reference.css";

// The comparison disclosure keeps the existing local explanation. The registry
// dialog uses the free c-tabs-9 and c-switch-1 compositions for live samples.
export function WorkflowHelp() {
  return (
    <Collapsible className="max-w-xl">
      <CollapsibleTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full text-sm shadow-none">
          <Sparkles className="size-3.5" />
          See how it works
          <ArrowUpRight className="size-3.5" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <p className="mt-3 rounded-lg border bg-muted/40 p-3 text-start text-sm leading-6 text-muted-foreground">
          Choose a block, open its source tab, and copy the component files into your project. Keep
          the shared styles, fonts and license notices with the files.
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}

const instructions = [
  [
    "Choose a starting point",
    "In the block catalog, try the examples with your keyboard. Check the phone layout before choosing one.",
  ],
  [
    "Bring the files into your project",
    "Open the source tab, review the imports and download the project. Install the dependencies listed in its package file.",
  ],
  [
    "Connect your data",
    "Replace the sample rows, then check the empty state and keyboard focus. Keep the license notices with the source.",
  ],
];

export function Docs({ trigger }: { trigger?: ReactElement }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="lg" className="shadow-none">
            <BookOpen data-icon="inline-start" />
            View Docs
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[85dvh] overflow-y-auto">
        <DialogHeader className="pe-6">
          <DialogTitle>Bricklane quick start</DialogTitle>
          <DialogDescription>From the first preview to your own working screen.</DialogDescription>
        </DialogHeader>
        <ol className="grid gap-4">
          {instructions.map(([title, detail], index) => (
            <li className="flex gap-3" key={title}>
              <IconTile variant="frame" size="sm" aria-hidden="true">
                {index + 1}
              </IconTile>
              <div>
                <h3 className="font-medium">{title}</h3>
                <p className="mt-1 text-muted-foreground">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}

export function Registry({ trigger }: { trigger?: ReactElement }) {
  const [enabled, setEnabled] = useState(false);
  const id = useId();
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="lg">
            <LayoutGrid data-icon="inline-start" />
            Browse Registry
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[85dvh] overflow-y-auto">
        <DialogHeader className="pe-6">
          <DialogTitle>Bricklane registry</DialogTitle>
          <DialogDescription>Try three components from the local demo.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="tile" className="min-w-0">
          <TabsList aria-label="Components" className="w-full">
            <TabsTrigger value="tile">Icon tile</TabsTrigger>
            <TabsTrigger value="badge">Badge</TabsTrigger>
            <TabsTrigger value="switch">Switch</TabsTrigger>
          </TabsList>
          <TabsContent value="tile">
            <div className="flex h-24 items-center justify-center gap-3 rounded-lg border">
              {(["outline", "frame", "solid"] as const).map((variant) => (
                <IconTile variant={variant} key={variant}>
                  <Box />
                </IconTile>
              ))}
            </div>
            <p className="mt-3 text-muted-foreground">
              Choose an outline, a raised frame or a solid background for the same icon.
            </p>
          </TabsContent>
          <TabsContent value="badge">
            <div className="flex h-24 items-center justify-center gap-2 rounded-lg border">
              <Badge variant="outline">In review</Badge>
              <Badge variant="success-light">Approved</Badge>
            </div>
            <p className="mt-3 text-muted-foreground">
              Pair each color with a short, readable status.
            </p>
          </TabsContent>
          <TabsContent value="switch">
            <Field orientation="horizontal" className="h-24 justify-center rounded-lg border px-4">
              <Switch id={id} checked={enabled} onCheckedChange={setEnabled} />
              <FieldLabel htmlFor={id} className="flex-none">
                Show previews
              </FieldLabel>
            </Field>
            <p role="status" className="mt-3 text-muted-foreground">
              {enabled ? "Previews are on." : "Previews are off."} This setting only changes the
              example.
            </p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export function ReadingLinks() {
  return (
    <div className="flex shrink-0 flex-wrap gap-2.5">
      <Docs />
      <Registry />
    </div>
  );
}
