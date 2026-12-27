import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import tower from "./assets/architecture.jpg";
import { Wordmark, type ToolName } from "./invite-marks";
import { InvitePanel } from "./invite-panel";
import { BuilderPitch } from "./invite-pitch";

const examples: ToolName[] = [
  "Vercel",
  "Replit",
  "GitHub",
  "Google",
  "Supabase",
  "OpenAI",
  "Resend",
  "Clerk",
];

function LogoStrip() {
  const [paused, setPaused] = useState(false);
  const Toggle = paused ? Play : Pause;
  return (
    <div className="invite-logos group/logos relative text-white/70">
      <div className="mb-4 flex h-5 items-center justify-between">
        <p>Tools for leading builders</p>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          className="invite-pause text-white/80 hover:text-white [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/logos:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
          aria-label={paused ? "Resume logo animation" : "Pause logo animation"}
          onClick={() => setPaused(!paused)}
        >
          <Toggle aria-hidden="true" />
        </Button>
      </div>
      <div className="invite-window overflow-hidden">
        <div data-paused={paused} className="invite-motion invite-track flex w-max">
          {[false, true].map((duplicate) => (
            <ul
              key={String(duplicate)}
              aria-label={duplicate ? undefined : "Example tools"}
              aria-hidden={duplicate}
              className="flex items-center gap-6 pe-6"
            >
              {examples.map((name) => (
                <li key={name}>
                  <Wordmark name={name} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CustomerLogos({ block }: BlockProps) {
  return (
    <InvitePanel label={block.name} className="bg-[#004d3c]">
      <img
        src={tower}
        alt=""
        width={1000}
        height={667}
        className="invite-towers pointer-events-none absolute"
      />
      <CardContent className="invite-scene px-6 pt-6 pb-40">
        <BuilderPitch accent="bg-lime-400 text-lime-950 hover:bg-lime-300">
          <LogoStrip />
        </BuilderPitch>
      </CardContent>
    </InvitePanel>
  );
}
