import { Badge } from "@/components/reui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Item } from "@/components/ui/item";
import type { BlockProps } from "@/data/types";
import { BuilderGuide } from "./callout-guide";

function ColorBands() {
  return (
    <div className="relative hidden items-center justify-center p-8 md:flex lg:p-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(currentColor_1px,transparent_1px)] bg-size-[18px_18px] opacity-15 [mask-image:radial-gradient(closest-side,black,transparent)]"
      />
      <Item
        className="relative aspect-4/3 max-w-[26rem] overflow-hidden rounded-lg border-0 bg-[#322364] p-0"
        role="img"
        aria-label="Flowing ribbons of peach, violet and blue light"
      >
        <div
          className="absolute inset-0"
          style={{
            background: [
              "radial-gradient(ellipse 115% 85% at 15% -8%, #fff1cb, #ffc4a5 34%, #ff7983 52%, transparent 76%)",
              "radial-gradient(ellipse 95% 128% at 102% 107%, #88d6ff, #596aff 39%, #6025dd 55%, transparent 70%)",
              "linear-gradient(155deg, #fc8eab 35%, #9a58ff 65%, #1b1648)",
            ].join(","),
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -top-[68%] -left-[32%] h-[150%] w-[150%] -rotate-25 rounded-[48%] shadow-[0_0_16px_#ffdcc888,0_8px_32px_#d09aff,inset_0_-14px_36px_#ffecd455]"
        />
      </Item>
    </div>
  );
}

export default function FeatureStrip({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-dvh w-full items-center justify-center p-6"
    >
      <Card className="grid w-full max-w-6xl gap-0 py-0 md:grid-cols-[1.25fr_1fr]">
        <CardContent className="flex flex-col items-start justify-center px-6 py-8 min-[360px]:px-8 md:pe-0 md:ps-10 lg:ps-14">
          <Badge size="lg" variant="primary-light">
            Premium Blocks
          </Badge>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-balance sm:text-3xl lg:text-4xl">
            Bricklane Blocks. Ship Faster.
          </h2>
          <p className="mt-4 max-w-md text-base text-pretty text-muted-foreground">
            Production-ready blocks with sensible defaults and built-in accessibility. Skip the UI
            grind. Build what only your team can build.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <BuilderGuide label="Browse Blocks" />
            <BuilderGuide label="Read The Docs" />
          </div>
          <ul className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {["Copy & paste ready", "Theme-aware tokens", "TypeScript first"].map((benefit) => (
              <li
                className="inline-flex items-center gap-2 before:size-1 before:rounded-full before:bg-current/40 first:before:hidden"
                key={benefit}
              >
                {benefit}
              </li>
            ))}
          </ul>
        </CardContent>
        <ColorBands />
      </Card>
    </section>
  );
}
