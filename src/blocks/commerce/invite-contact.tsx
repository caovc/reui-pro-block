import { MessageSquare } from "lucide-react";
import { CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { StartButton } from "./callout-actions";
import { DemoBooking } from "./invite-booking";
import { InvitePanel } from "./invite-panel";

export default function SalesContact({ block }: BlockProps) {
  return (
    <InvitePanel
      label={block.name}
      className="bg-[radial-gradient(ellipse_40%_180%_at_0%_100%,#00213480,transparent)]"
    >
      <CardContent className="invite-contact relative grid items-center gap-6 p-6">
        <div className="flex flex-col gap-4">
          <h2 className="text-3xl leading-10 font-semibold text-balance text-zinc-200 lg:text-4xl">
            Build Faster with Bricklane
          </h2>
          <p className="text-base text-white/70">
            Ready-made components and blocks for building polished modern apps faster.
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <StartButton
            size="lg"
            variant="outline"
            prompt="Let’s talk about your project"
            className="border-white/10 bg-white/5 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/15"
          >
            <MessageSquare aria-hidden="true" data-icon="inline-start" />
            Contact Us
          </StartButton>
          <DemoBooking />
        </div>
      </CardContent>
    </InvitePanel>
  );
}
