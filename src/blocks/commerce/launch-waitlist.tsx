import type { BlockProps } from "@/data/types";
import { LaunchConsole } from "./launch-console";
import { ProductBadge, Split } from "./launch-layout";
import { CloudProof, PreviewSignup } from "./launch-signup";

export default function WaitlistHero({ block }: BlockProps) {
  return (
    <Split block={block}>
      <div className="grid gap-6">
        <ProductBadge cloud>Bricklane Cloud</ProductBadge>
        <h1 className="text-4xl leading-tight font-semibold tracking-[-0.035em] @5xl:text-5xl">
          Modern cloud tools
          <span className="block text-muted-foreground">built for scale</span>
        </h1>
        <p className="max-w-[38rem] text-muted-foreground">
          Manage deployments and track service demand in one place. See how each release affects the
          activity in your online store.
        </p>
        <PreviewSignup />
        <CloudProof />
      </div>
      <div className="launch-bloom grid aspect-4/3 place-items-center">
        <LaunchConsole
          view="analytics"
          interactive
          className="w-[87.5%] shadow-xl ring-[6px] ring-white/30"
        />
      </div>
    </Split>
  );
}
