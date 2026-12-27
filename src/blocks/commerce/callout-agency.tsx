import { Calendar, MessageSquare } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { PricingBrandmarks } from "./pricing-brandmarks";
import { StartButton } from "./callout-actions";
import { ConsolePreview } from "./callout-preview";
import "./callout-agency.css";

export default function AgencyBooking({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference w-full px-4 py-12">
      <div className="mx-auto grid max-w-7xl min-w-0 items-center gap-8 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <Badge size="xl" radius="full" variant="outline" className="h-7">
            Get Started
          </Badge>
          <h2 className="text-3xl leading-[1.06] font-semibold sm:text-4xl lg:text-5xl">
            Build Something <span className="block">People Love</span>
          </h2>
          <p className="text-base text-pretty text-muted-foreground">
            Turn your ideas into polished digital products with a team that shapes the strategy,
            refines the experience, and launches with confidence. From early concepts to
            production-ready releases, we build work that stays clear, useful, and ready to grow.
          </p>
          <div className="flex flex-wrap gap-4">
            <StartButton size="lg" prompt="Book a Call">
              <Calendar data-icon="inline-start" aria-hidden="true" /> Book a Call
            </StartButton>
            <StartButton size="lg" prompt="Contact Us" variant="outline">
              <MessageSquare data-icon="inline-start" aria-hidden="true" /> Contact Us
            </StartButton>
          </div>
          <div className="w-full max-w-md text-muted-foreground">
            <Separator className="mb-6" />
            <p className="mb-4 text-sm">Trusted by leading builders</p>
            <div className="callout-marks">
              <div className="callout-marks-track">
                <PricingBrandmarks />
                <div aria-hidden="true">
                  <PricingBrandmarks />
                </div>
              </div>
            </div>
          </div>
        </div>
        <ConsolePreview />
      </div>
    </section>
  );
}
