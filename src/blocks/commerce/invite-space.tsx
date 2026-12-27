import { Card, CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import earth from "./assets/invite/2k_earth_nightmap.jpg";
import { CalloutGlobe } from "./callout-globe";
import { Grain } from "./invite-panel";
import { BuilderPitch } from "./invite-pitch";

export default function SpaceLaunch({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference dark relative isolate w-full overflow-hidden rounded-xl bg-black px-5.5 py-8 text-zinc-200 md:py-12"
    >
      <Grain />
      <div className="invite-panel relative mx-auto w-full max-w-7xl">
        <div
          aria-hidden="true"
          className="invite-sun absolute aspect-square rounded-full bg-orange-400 shadow-[0_0_30px_#ff950030]"
        />
        <CalloutGlobe
          kind="earth"
          texture={earth}
          className="invite-orbit absolute shadow-[0_0_40px_#2d92cb40]"
        />
        <Card className="relative gap-0 bg-[radial-gradient(circle_at_4%_6%,#ffffff10,transparent_42%)] bg-neutral-950/40 p-0 text-zinc-200 shadow-[0_0_0_4px_#ffffff06_inset,0_4px_30px_#0003] ring-1 ring-white/12 backdrop-blur-[7px]">
          <CardContent className="invite-scene p-6 pb-39">
            <BuilderPitch space />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
