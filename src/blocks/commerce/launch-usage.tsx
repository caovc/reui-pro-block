import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { BlockProps } from "@/data/types";
import { LaunchActions } from "./launch-actions";
import { AgentTools, BrandRow, Split, StatusBadge } from "./launch-layout";
import { usageGeometry, usagePeriods } from "./launch-model";
import { Ground } from "./launch-scene";

const bars = usageGeometry(usagePeriods);
const cap = "M4 21 37 2Q41 0 45 2L78 21Q82 23 78 25L45 44Q41 46 37 44L4 25Q0 23 4 21Z";

function UsagePlot({
  current,
  onSelect,
}: {
  current: number | null;
  onSelect: (next: number | null) => void;
}) {
  return (
    <div role="group" aria-label="Token usage by period" className="relative aspect-[620/500]">
      <Ground caption="MCP Usage Velocity" />
      {bars.map(({ value, peak, left, bottom, height, extrusion }, index) => (
        <Button
          key={index}
          variant="ghost"
          type="button"
          aria-pressed={current === index}
          aria-label={"Period " + (index + 1) + ", " + value + "k tokens"}
          title={value + "k tokens"}
          onClick={() => onSelect(current === index ? null : index)}
          className="launch-bar absolute w-[13.25%] rounded-md border-0 p-0 hover:bg-transparent focus-visible:ring-teal-300 dark:hover:bg-transparent"
          style={{ left: left + "%", bottom: bottom + "%", height: height + "%" }}
        >
          <svg
            viewBox={"0 0 82 " + (46 + extrusion)}
            className="size-full overflow-visible"
            aria-hidden="true"
          >
            <g className="launch-column" style={{ animationDelay: index * 80 + "ms" }}>
              <path d={"M2 23v" + extrusion + "l39 22 39-22V23Z"} fill="#0b0d0e" stroke="#353738" />
              <path
                d={cap}
                transform={"translate(0 " + extrusion + ")"}
                fill="#0a0d0e"
                stroke="#252829"
              />
              <path d={cap} fill="#17191a" stroke="#3a3f41" className="launch-cap" />
              <text
                transform="translate(42 27) rotate(-30) skewX(15)"
                textAnchor="middle"
                fontSize="14"
                fill={peak ? "#2dd4bf" : "#e5e7eb"}
              >
                {value}%
              </text>
              {peak && (
                <text
                  fontSize="13"
                  fill="#d1d5db"
                  textAnchor="middle"
                  transform="translate(26 130) rotate(-90) skewX(-12)"
                >
                  Unusual usage spike
                </text>
              )}
            </g>
          </svg>
        </Button>
      ))}
    </div>
  );
}

export default function UsageHero({ block }: BlockProps) {
  const [current, setCurrent] = useState<number | null>(null);
  return (
    <Split block={block} className="launch-night">
      <div className="relative z-10 grid gap-6">
        <div role="status">
          <StatusBadge dark>
            {current === null
              ? "Usage velocity elevated"
              : usagePeriods[current] + "k tokens · period " + (current + 1)}
          </StatusBadge>
        </div>
        <h1 className="max-w-[37rem] text-2xl leading-tight font-semibold tracking-[-0.035em] @3xl:text-4xl">
          Keep <mark className="rounded-md bg-white/10 px-1.5 text-inherit">agent workflows</mark>{" "}
          running as demand grows and your team takes on more work
        </h1>
        <p className="max-w-[38rem] text-white/65">
          Track MCP activity by period, spot unusual usage and check how much of the token budget
          your team has used.
        </p>
        <AgentTools />
        <LaunchActions
          primary="Get All-access"
          secondary="View Plans"
          secondaryKind="plans"
          className="*:w-full @lg:*:w-auto"
          primaryClassName="bg-teal-400 text-teal-950 hover:bg-teal-300"
          secondaryClassName="border-transparent bg-white/10 text-white/85 hover:bg-white/20 hover:text-white"
        />
        <BrandRow label="Tools for a growing team" />
      </div>
      <UsagePlot current={current} onSelect={setCurrent} />
    </Split>
  );
}
