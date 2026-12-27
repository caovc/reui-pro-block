import type { PointerEvent } from "react";
import type { BlockProps } from "@/data/types";
import { LaunchConsole, LaunchZoom } from "./launch-console";
import { ProductBadge, Split } from "./launch-layout";
import { consoleTilt } from "./launch-model";
import { CloudProof, PreviewSignup } from "./launch-signup";

function tilt(event: PointerEvent<HTMLDivElement>) {
  if (
    event.pointerType === "touch" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const host = event.currentTarget;
  const { left, top, width, height } = host.getBoundingClientRect();
  const turn = consoleTilt(event.clientX - left, event.clientY - top, width, height);
  host.style.setProperty("--turn-x", turn.x + "deg");
  host.style.setProperty("--turn-y", turn.y + "deg");
}

function reset(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty("--turn-x");
  event.currentTarget.style.removeProperty("--turn-y");
}

export default function CrewHero({ block }: BlockProps) {
  return (
    <Split block={block}>
      <div
        className="launch-midnight aspect-8/5"
        onPointerMove={tilt}
        onPointerLeave={reset}
        onPointerCancel={reset}
      >
        <div data-tilt="" className="absolute top-[10%] inset-x-[6.25%]">
          <LaunchConsole view="staffing" className="shadow-2xl ring-4 ring-white/15" />
        </div>
        <LaunchZoom view="staffing" />
      </div>
      <div className="grid gap-6">
        <ProductBadge cloud>Bricklane Cloud</ProductBadge>
        <h1 className="text-4xl leading-tight font-semibold tracking-[-0.035em] @5xl:text-5xl">
          Modern cloud tools
          <span className="block text-muted-foreground">for growing teams</span>
        </h1>
        <p className="max-w-[38rem] text-muted-foreground">
          Review team coverage and coordinate changes across your cloud projects. See who is on
          call, check open shifts and keep each request with the right crew.
        </p>
        <PreviewSignup />
        <CloudProof />
      </div>
    </Split>
  );
}
