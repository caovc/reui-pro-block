import { useId } from "react";
import { Card } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { StartBuilding } from "./callout-actions";
import "./callout-streams.css";

// Each row is one full period. The second copy joins at the same height
// and slope, including when the translated SVG loops back to the start.
const lines = Array.from({ length: 30 }, (_, row) => {
  const t = row / 29;
  const strength = Math.sin(Math.PI * t);
  const points = Array.from({ length: 101 }, (_, column) => {
    const phase = (column / 100) * 2 * Math.PI - 4.1 * (t - 0.5);
    const y = 68 + 404 * t + (14 + 60 * strength ** 2) * Math.sin(phase);
    return (column === 0 ? "M" : "L") + column * 14 + " " + y.toFixed(2);
  });
  return { d: points.join(" "), opacity: 0.13 + 0.48 * strength };
});

function LightStreams() {
  const id = useId();
  const tint = id + "-tint";
  return (
    <div className="callout-streams" aria-hidden="true">
      <svg viewBox="0 0 2800 540" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id={tint} gradientUnits="userSpaceOnUse" x1="0" x2="1400">
            <stop stopColor="#9f5ff8" />
            <stop offset=".25" stopColor="#1676ea" />
            <stop offset=".5" stopColor="#d46b41" />
            <stop offset=".75" stopColor="#1676ea" />
            <stop offset="1" stopColor="#9f5ff8" />
          </linearGradient>
        </defs>
        <g id={id} stroke={"url(#" + tint + ")"} strokeWidth="1.75">
          {lines.map(({ d, opacity }) => (
            <path key={d} d={d} opacity={opacity} />
          ))}
        </g>
        <use href={"#" + id} x="1400" />
      </svg>
    </div>
  );
}

export default function FinalConversion({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-dvh w-full items-center p-6"
    >
      <Card className="relative isolate w-full items-center gap-0 bg-[#080710] px-6 py-20 text-center text-[#f8f7ff] md:py-32">
        <LightStreams />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,5,13,.78),transparent_70%)]"
        />
        <div className="relative flex flex-col items-center">
          <h2 className="text-3xl leading-[1.08] font-semibold tracking-tight text-balance min-[360px]:text-4xl sm:text-5xl md:text-6xl">
            Ship Interfaces <span className="block">Worth Showing</span>
          </h2>
          <p className="mt-6 mb-8 max-w-xl text-base leading-7 text-balance text-[#c5c5d7] sm:text-lg sm:leading-8">
            Ready-made Bricklane blocks make every release look considered from day one, so you ship
            polished UI without a redesign pass.
          </p>
          <StartBuilding />
        </div>
      </Card>
    </section>
  );
}
