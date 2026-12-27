import { useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { BrandGlyph } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { BlockProps } from "@/data/types";
import { LaunchActions } from "./launch-actions";
import { Access, Actions, Activity, Adoption, Method, Tasks, Team, Totals } from "./launch-faces";
import { AgentTools, BrandRow, ProductBadge, Split } from "./launch-layout";
import { changeConnection } from "./launch-model";
import "./launch-blocks.css";

type Panel = [name: string, face: ComponentType, x: number, y: number, width: number, side: string];

const panels: Panel[] = [
  ["Access request", Access, 344, 181, 262, "left"],
  ["Task summary", Tasks, 763, 218, 280, "right"],
  ["Order totals", Totals, 390, 354, 404, "north"],
  ["Team members", Team, 189, 513, 270, "south"],
  ["Quick actions", Actions, 644, 421, 168, "right"],
  ["Distance trend", Activity, 818, 530, 256, "north"],
  ["Payment options", Method, 592, 577, 164, "right"],
  ["Feature adoption", Adoption, 441, 692, 170, "south"],
];

function Example({
  panel,
  index,
  connected,
  toggle,
}: {
  panel: Panel;
  index: number;
  connected: boolean;
  toggle: () => void;
}) {
  const [name, Face, x, y, width, side] = panel;
  return (
    <div className={"launch-facet launch-" + side} style={{ left: x, top: y, width }}>
      <div
        inert
        aria-hidden="true"
        className="launch-miniature @container"
        style={{
          animationDelay: index * 65 + "ms",
          animationDuration: "520ms," + (4 + index * 0.45) + "s",
        }}
      >
        <Face />
      </div>
      <Dialog>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            aria-label={"Open " + name + " example"}
            className="absolute inset-0 size-full rounded-2xl bg-transparent hover:bg-transparent focus-visible:ring-lime-300 dark:hover:bg-transparent"
          />
        </DialogTrigger>
        <DialogContent className="reui-reference max-h-[86dvh] overflow-auto">
          <DialogHeader className="pe-6">
            <DialogTitle>{name}</DialogTitle>
            <DialogDescription>
              Try the component with sample data. Changes are local to this example.
            </DialogDescription>
          </DialogHeader>
          <div className="@container grid min-w-0 items-center rounded-xl border p-2">
            <Face />
          </div>
          <Button variant={connected ? "outline" : "default"} onClick={toggle}>
            {connected ? "Disconnect example" : "Connect example"}
          </Button>
          <p className="text-sm text-muted-foreground" role="status">
            {name} {connected ? "connected" : "disconnected"} in this preview.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProductScene() {
  const host = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string[]>([]);
  useLayoutEffect(() => {
    const node = host.current;
    if (!node) return;
    const size = () =>
      node.style.setProperty("--launch-scale", String(node.getBoundingClientRect().width / 1000));
    size();
    const observer = new ResizeObserver(size);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={host}
      role="group"
      aria-label="Component previews"
      className="relative mx-auto aspect-[1000/790] w-full @max-xl:w-[88%]"
    >
      <div className="launch-stage">
        <div className="launch-lattice" aria-hidden="true" />
        <div className="launch-packet" aria-hidden="true" />
        {panels.map((panel, index) => (
          <Example
            key={panel[0]}
            panel={panel}
            index={index}
            connected={selected.includes(panel[0])}
            toggle={() => setSelected((previous) => changeConnection(previous, panel[0]))}
          />
        ))}
        <Button
          variant="secondary"
          className="launch-hub"
          aria-label="Connect all examples"
          aria-pressed={selected.length === panels.length}
          onClick={() =>
            setSelected(selected.length === panels.length ? [] : panels.map(([name]) => name))
          }
        >
          <BrandGlyph className="size-7" />
        </Button>
        <span className="sr-only" role="status">
          {selected.length} of {panels.length} examples connected.
        </span>
      </div>
    </div>
  );
}

export default function BlocksHero({ block }: BlockProps) {
  return (
    <Split block={block} className="launch-evergreen">
      <div className="grid gap-6">
        <ProductBadge quiet>Built for React</ProductBadge>
        <h1 className="max-w-[35rem] text-2xl leading-tight font-semibold tracking-[-0.025em] @3xl:text-4xl">
          A component registry for building{" "}
          <mark className="rounded-md bg-black/30 px-1.5 text-white">modern apps</mark> with your
          coding agent
        </h1>
        <p className="max-w-xl text-white/70">
          Start with a working screen from the Bricklane registry. Explore components, check their
          APIs and adapt the source to your own project.
        </p>
        <AgentTools />
        <LaunchActions
          primary="Start Building"
          secondary="Read Docs"
          secondaryKind="docs"
          className="*:w-full @lg:*:w-auto"
          primaryClassName="bg-lime-400 text-lime-950 hover:bg-lime-300"
          secondaryClassName="border-transparent bg-white/10 text-white hover:bg-white/20 hover:text-white"
        />
        <BrandRow label="Example team tools" />
      </div>
      <ProductScene />
    </Split>
  );
}
