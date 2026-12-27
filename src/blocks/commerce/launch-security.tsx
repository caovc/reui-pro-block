import { ArrowRight } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { LaunchActions } from "./launch-actions";
import { LaunchConsole, LaunchZoom } from "./launch-console";
import { ProductBadge, Split } from "./launch-layout";

export default function SecurityHero({ block }: BlockProps) {
  return (
    <Split block={block}>
      <div className="grid gap-6">
        <ProductBadge>
          Explore Bricklane blocks <ArrowRight className="size-3.5" />
        </ProductBadge>
        <h1 className="text-4xl leading-tight font-semibold tracking-[-0.035em] @5xl:text-6xl">
          Modern React UI
          <span className="block text-muted-foreground">made for MCP</span>
        </h1>
        <p className="max-w-[38rem] text-muted-foreground">
          Start with a working dashboard. Browse typed components, inspect each example and give
          your coding agent the details it needs to adapt the layout.
        </p>
        <LaunchActions primary="Buy Now" primaryKind="plans" secondary="Explore" />
      </div>
      <div className="launch-city aspect-8/5">
        <LaunchConsole
          view="security"
          className="absolute start-[7.5%] top-[12%] w-[114%] shadow-xl ring-4 ring-white/20"
        />
        <LaunchZoom view="security" />
      </div>
    </Split>
  );
}
