// ReUI c-frame-1 in its ghost variant, paired with the shared progress Stepper.
import { ArrowLeft, CircleCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { useOnboarding, OnboardingSuccess } from "./onboarding-shared";
import { OnboardingActions, OnboardingNav, OnboardingPanel } from "./onboarding-steps";

export default function ProgressSetup({ block }: { block: BlockMeta }) {
  const flow = useOnboarding(block);
  return (
    <div className="reui-reference relative grid min-h-svh w-full min-w-0 grid-cols-1 place-items-center bg-background px-3.5 py-20">
      <h1 className="sr-only">{block.name}</h1>
      <OnboardingNav flow={flow} mode="bar" className="fixed inset-x-0 top-0 z-10" />
      <header className="absolute inset-x-0 top-5 mx-auto flex w-full max-w-[85rem] items-center justify-between gap-2 px-12 max-[380px]:pr-5 sm:top-6 sm:px-10">
        <div className="relative flex shrink-0 items-center gap-2 text-base font-medium tracking-tight sm:text-lg">
          {flow.step > 1 && !flow.done && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Back to previous step"
              onClick={flow.back}
              className="absolute top-1/2 -left-9"
              // Pressed buttons use the translate property. Keep centering independent.
              style={{ transform: "translateY(-50%)" }}
            >
              <ArrowLeft />
            </Button>
          )}
          <BrandMark className="size-7" />
          Bricklane
        </div>
        <span
          className="flex items-center gap-1 text-sm whitespace-nowrap text-muted-foreground max-[350px]:text-xs"
          aria-live="polite"
        >
          {flow.done ? (
            <>
              <CircleCheck className="size-4" />
              Workspace ready
            </>
          ) : (
            <>
              Step {flow.step} of {flow.steps.length}
            </>
          )}
        </span>
      </header>
      <Frame variant="ghost" className="w-full min-w-0 max-w-[36.25rem] p-1.5">
        <FramePanel className="flex min-h-[min(42rem,calc(100svh-10.625rem))] min-w-0 flex-col gap-10 p-5 min-[370px]:p-8 sm:min-h-[44.125rem] sm:p-16">
          {flow.done ? (
            <div className="flex min-h-0 flex-1 items-stretch [&>[role=tabpanel]]:my-0! [&>[role=tabpanel]]:min-h-full [&>[role=tabpanel]>:first-child]:mt-auto [&>[role=tabpanel]>:last-child]:mt-auto">
              <OnboardingSuccess flow={flow} />
            </div>
          ) : (
            <>
              <OnboardingPanel flow={flow} />
              <OnboardingActions flow={flow} hideBack className="mt-auto" />
            </>
          )}
        </FramePanel>
      </Frame>
    </div>
  );
}
