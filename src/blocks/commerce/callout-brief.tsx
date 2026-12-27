import { useId } from "react";
import { FileText } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import type { BlockProps } from "@/data/types";
import { Signup } from "./callout-signup";

const squares = Array.from({ length: 30 }, (_, i) => ({
  x: 40 * ((i * 11 + 2) % 25),
  y: 40 * ((i * 7 + 6) % 19),
  delay: (-(i * 1.7) % 6) + "s",
}));

function BriefGrid() {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute -top-36 left-1/2 h-[800px] w-[1040px] max-w-none -translate-x-1/2 skew-y-12 text-foreground opacity-[0.035] [mask-image:radial-gradient(closest-side,black,transparent)] dark:opacity-[0.09]"
    >
      <defs>
        <pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse">
          <path fill="none" stroke="currentColor" d="M0 40V0h40" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={"url(#" + id + ")"} />
      {squares.map(({ x, y, delay }) => (
        <rect
          key={x + "-" + y}
          x={x}
          y={y}
          width="40"
          height="40"
          fill="currentColor"
          opacity=".55"
          className="motion-safe:animate-pulse"
          style={{ animationDelay: delay, animationDuration: "6s" }}
        />
      ))}
    </svg>
  );
}

export default function WorkEmail({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-dvh w-full items-center justify-center p-6"
    >
      <Frame className="w-full max-w-5xl">
        <FramePanel className="isolate bg-transparent px-5 py-14 text-center sm:py-20">
          <BriefGrid />
          <div className="relative flex flex-col items-center">
            <Badge variant="secondary" size="lg">
              <FileText aria-hidden="true" /> Release Brief
            </Badge>
            <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-tight text-balance sm:mt-5 sm:text-5xl">
              Close The Launch Gap
            </h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-balance text-muted-foreground sm:mt-5 sm:max-w-xl sm:text-lg sm:leading-8">
              Send the surface you are shipping. We map the risky handoffs across pricing, checkout,
              and onboarding before your team builds.
            </p>
            <div className="mt-8 flex w-full flex-col items-center gap-3">
              <Signup brief />
              <p className="text-sm leading-6 text-muted-foreground">
                One focused reply. No generic audit or drip campaign.
              </p>
            </div>
          </div>
        </FramePanel>
      </Frame>
    </section>
  );
}
