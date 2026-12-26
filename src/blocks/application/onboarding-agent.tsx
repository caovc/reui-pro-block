import { CircleCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { AgentPanel } from "./onboarding-agent-setup";
import { useOnboarding } from "./onboarding-shared";
import { OnboardingActions, OnboardingNav } from "./onboarding-steps";

export default function AgentOnboarding({ block }: { block: BlockMeta }) {
  const flow = useOnboarding(block);
  return (
    <div className="reui-reference flex min-h-svh w-full min-w-0 flex-col bg-background text-foreground">
      <h1 className="sr-only">{block.name}</h1>
      <header className="grid grid-cols-[1fr_min(36vw,18rem)_1fr] items-center gap-3 border-b px-4 py-3 sm:px-8">
        <div className="flex items-center gap-2 text-base font-medium tracking-tight">
          <BrandMark className="size-7" />
          <span className="hidden sm:inline">Bricklane</span>
        </div>
        <OnboardingNav flow={flow} mode="pills" />
        <div
          aria-live="polite"
          className="justify-self-end text-sm text-muted-foreground tabular-nums"
        >
          {flow.done ? (
            <>
              <span className="sr-only">Workspace ready</span>
              <CircleCheck className="size-4 text-foreground" />
            </>
          ) : (
            flow.step + " / " + flow.steps.length
          )}
        </div>
      </header>
      <div
        className={cn(
          "mx-auto flex w-full min-w-0 flex-1 flex-col px-4 py-12 sm:py-24",
          flow.done
            ? "max-w-sm justify-center px-12 [&_[role=tabpanel]]:flex-1 [&_[role=tabpanel]]:justify-center"
            : "max-w-[34rem]",
        )}
      >
        <AgentPanel flow={flow} />
      </div>
      {!flow.done && (
        <footer className="sticky bottom-0 z-20 border-t bg-background/95 px-3 py-3 backdrop-blur-sm">
          <OnboardingActions flow={flow} className="mx-auto max-w-lg" />
        </footer>
      )}
    </div>
  );
}
