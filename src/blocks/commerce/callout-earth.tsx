import { Card, CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import earth from "./assets/invite/2k_earth_nightmap.jpg";
import { StartButton } from "./callout-actions";
import { CalloutGlobe } from "./callout-globe";
import { BuilderGuide } from "./callout-guide";

export default function FooterDocs({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference w-full px-4 py-12">
      <Card className="relative isolate mx-auto w-full max-w-7xl bg-[#08090a] py-0 text-[#e6eaef] shadow-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_45%_150%_at_0%_30%,#091a20,transparent)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(currentColor_0.5px,transparent_0.65px)] bg-size-[3px_3px] opacity-15"
        />
        <CalloutGlobe
          kind="earth"
          texture={earth}
          className="absolute top-full -right-[8%] w-[112%] -translate-y-[35%] shadow-[0_0_48px_#3887ac4d] sm:w-[75%] md:top-1/2 md:-right-[16%] md:w-[65%] md:-translate-y-1/2"
        />
        <CardContent className="relative flex flex-col items-start gap-6 px-6 pt-10 pb-42 min-[370px]:px-12 min-[370px]:pt-12 sm:pb-48 md:pb-12">
          <h2 className="text-3xl leading-10 font-semibold text-balance md:max-w-[47%] lg:text-4xl">
            Build Modern Apps Faster{" "}
            <span className="block max-sm:text-[0.81em] max-sm:tracking-tight">
              With Bricklane Blocks
            </span>
          </h2>
          <p className="max-w-lg text-base text-[#a5a7aa] md:max-w-[min(47%,32rem)]">
            Install ready-made components and templates from the Bricklane catalog, then customize
            them for your product.
          </p>
          <div className="flex flex-wrap gap-4">
            <StartButton
              size="lg"
              className="bg-[#e5e5e5] text-[#181818] hover:bg-white focus-visible:ring-white/70"
            >
              Get Started
            </StartButton>
            <BuilderGuide
              label="Read Docs"
              large
              className="border-white/10 bg-white/5 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/15"
            />
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
