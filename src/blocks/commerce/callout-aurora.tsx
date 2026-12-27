import { Card } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { StartBuilding } from "./callout-actions";

export default function Aurora({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-dvh w-full items-center p-6"
    >
      <Card
        className="w-full items-center gap-8 px-6 py-20 text-center text-[#f3f8ff] md:py-32"
        style={{
          background: [
            "radial-gradient(ellipse 88% 85% at 58% 110%, oklch(65% .21 251) 0%, oklch(57% .22 254) 27%, oklch(37% .15 262) 60%, transparent 100%)",
            "oklch(14% .026 267)",
          ].join(","),
        }}
      >
        <h2 className="text-3xl leading-[1.05] font-semibold tracking-tight text-balance min-[360px]:text-4xl sm:text-5xl md:text-6xl">
          <span className="block">Build Your Interface</span>{" "}
          <span className="block">In An Afternoon.</span>
        </h2>
        <StartBuilding />
      </Card>
    </section>
  );
}
