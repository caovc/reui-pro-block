import type { BlockProps } from "@/data/types";
import { LaunchAction, LaunchRating } from "./launch-actions";
import { LaunchConsole } from "./launch-console";
import { BrandRow, ProductBadge, Split } from "./launch-layout";

export default function RevenueHero({ block }: BlockProps) {
  return (
    <Split block={block}>
      <div className="grid gap-6">
        <ProductBadge>Built for React</ProductBadge>
        <h1 className="max-w-[35rem] text-2xl leading-tight font-semibold tracking-[-0.035em] @3xl:text-4xl">
          A component registry for building{" "}
          <mark className="rounded-md bg-lime-300 px-1.5 text-lime-950">modern apps</mark> with your
          coding agent
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Browse a collection of components, dashboards and starter layouts. Check their APIs and
          try the controls before bringing the source into your project.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <LaunchAction>Get All-access</LaunchAction>
          <LaunchRating compact />
        </div>
        <BrandRow label="Works across your stack" color />
      </div>
      <div className="launch-aurora grid aspect-4/3 place-items-center">
        <LaunchConsole
          view="analytics"
          interactive
          className="w-[87.5%] shadow-lg ring-1 ring-white/30"
        />
      </div>
    </Split>
  );
}
