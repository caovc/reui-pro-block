import { useState } from "react";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { useOnboarding, OnboardingSuccess, type OnboardingFlow } from "./onboarding-shared";
import { OnboardingActions, OnboardingNav, OnboardingPanel } from "./onboarding-steps";
import { InboxPreview, ScreenCarousel } from "./onboarding-showcase-media";
import "./auth-growth.css";

type Props = { flow: OnboardingFlow };

function Header({ flow }: Props) {
  const hero = flow.variant === 9;
  return (
    <>
      <OnboardingNav flow={flow} mode="bar" className="absolute inset-x-0 top-0 z-10" />
      <header
        className={cn(
          "mx-auto flex w-full min-w-0 items-center justify-between gap-2 text-sm",
          hero
            ? "max-w-[90rem] px-6 py-7 lg:px-14 lg:pt-12"
            : "max-w-[85rem] py-5 pl-11 pr-5 sm:px-10 sm:py-6",
        )}
      >
        <div className="relative flex items-center gap-2 text-base font-medium tracking-tight sm:text-lg">
          {!hero && !flow.done && flow.step > 1 && (
            <Button
              className="absolute -left-9"
              size="icon-sm"
              variant="ghost"
              type="button"
              aria-label="Back to previous step"
              onClick={flow.back}
            >
              <ArrowLeft />
            </Button>
          )}
          <BrandMark className="size-7" />
          Bricklane
        </div>
        <span
          aria-live="polite"
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-muted-foreground max-[360px]:text-xs"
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
    </>
  );
}

function Setup({ flow }: Props) {
  if (flow.done) return <OnboardingSuccess flow={flow} />;
  const hero = flow.variant === 9;
  return (
    <>
      <OnboardingPanel flow={flow} optionalBadge={flow.variant === 7} />
      <OnboardingActions
        flow={flow}
        hideBack={!hero}
        nextLabel={hero ? "Next step" : "Continue"}
        finishLabel="Create workspace"
        className="mt-auto"
      />
    </>
  );
}

function InboxLayout({ flow, onExit }: Props & { onExit: () => void }) {
  return (
    <>
      <div className="mx-auto flex w-full min-w-0 max-w-[66rem] flex-1 items-center px-4 py-6">
        <Card className="grid w-full min-w-0 grid-cols-1 gap-0 p-0 lg:min-h-[46rem] lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-10 px-6 py-7 sm:p-12 lg:px-14 lg:py-16">
            <Setup flow={flow} />
          </div>
          <section
            aria-label="Inbox preview"
            className="relative hidden min-w-0 overflow-hidden border-l bg-muted/50 lg:block"
          >
            <div className="absolute top-[18%] left-[19%] w-[25rem] overflow-hidden rounded-xl border shadow-2xl shadow-foreground/10">
              <InboxPreview values={flow.values} />
            </div>
          </section>
        </Card>
      </div>
      <footer className="hidden min-h-16 items-center justify-center gap-1 text-sm text-muted-foreground sm:flex">
        <span className="mr-2 text-xs">2026 Bricklane</span>
        {[
          [
            "Privacy Policy",
            "This setup runs in the current preview. Photos and form entries stay in memory until you reset or leave the page.",
          ],
          [
            "Support",
            "Use the progress strip or back arrow to review an earlier step. The workspace address should use lowercase letters, numbers and hyphens. Invitations are simulated.",
          ],
          [
            "Sign out",
            "End this local session and clear the setup answers? This only affects this preview.",
          ],
        ].map(([label, detail]) => (
          <Dialog key={label}>
            <DialogTrigger asChild>
              <Button variant="ghost" type="button" className="font-normal">
                {label}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{label}</DialogTitle>
                <DialogDescription>{detail}</DialogDescription>
              </DialogHeader>
              {label === "Sign out" && (
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button type="button" onClick={onExit}>
                    End preview
                  </Button>
                </DialogFooter>
              )}
            </DialogContent>
          </Dialog>
        ))}
      </footer>
    </>
  );
}

function GalleryLayout({ flow }: Props) {
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[74rem] flex-1 grid-cols-1 items-center gap-20 overflow-clip px-4 pt-10 pb-14 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-24">
      <div className="mx-auto flex min-h-[32rem] w-full min-w-0 max-w-[26rem] flex-col gap-10">
        <Setup flow={flow} />
      </div>
      <ScreenCarousel values={flow.values} />
    </div>
  );
}

function MarketingLayout({ flow }: Props) {
  const reduced = useMotionPolicy();
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[75rem] flex-1 grid-cols-1 items-center gap-10 px-6 pt-3 pb-12 lg:grid-cols-[1fr_minmax(0,31.25rem)] lg:gap-20 lg:pb-24">
      <div
        aria-hidden
        className={cn(
          "growth-gradient opacity-35 sm:opacity-100 dark:opacity-40",
          reduced && "[&_i]:animate-none!",
        )}
      >
        <i />
        <i />
        <i />
        <div className="absolute right-[16%] bottom-[-18%] size-[33rem] rounded-full bg-blue-400/30 blur-[100px]" />
      </div>
      <section className="grid min-w-0 justify-items-start gap-6">
        <Badge variant="outline" className="rounded-full bg-background/85 px-3 py-1.5 text-sm">
          <span className="size-1.5 rounded-full bg-current" />
          Guided workspace setup
        </Badge>
        <h2 className="max-w-[16ch] text-3xl leading-[1.07] font-semibold tracking-tight sm:text-5xl xl:text-[56px]">
          A place for your team’s first project.
        </h2>
        <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
          Choose your first workflows, set up a shared workspace and bring your teammates in.
        </p>
      </section>
      <Card className="flex min-h-[36rem] min-w-0 flex-col gap-12 px-5 pt-7 pb-4 min-[380px]:px-6 sm:px-8 sm:pt-9">
        <Setup flow={flow} />
      </Card>
    </div>
  );
}

export default function OnboardingShowcase({ block }: { block: BlockMeta }) {
  const flow = useOnboarding(block);
  const [signedOut, signOut] = useState(false);
  return (
    <section
      aria-label={block.name}
      className="reui-reference relative isolate flex min-h-svh min-w-0 flex-col bg-background text-foreground"
    >
      <h1 className="sr-only">{block.name}</h1>
      {signedOut ? (
        <div className="grid flex-1 place-items-center p-6">
          <div className="grid justify-items-center gap-4">
            <BrandMark className="size-10" />
            <h2 className="font-medium">Signed out of this preview</h2>
            <Button onClick={() => signOut(false)}>Start again</Button>
          </div>
        </div>
      ) : (
        <>
          <Header flow={flow} />
          {flow.variant === 1 ? (
            <InboxLayout
              flow={flow}
              onExit={() => {
                flow.reset();
                signOut(true);
              }}
            />
          ) : flow.variant === 7 ? (
            <GalleryLayout flow={flow} />
          ) : (
            <MarketingLayout flow={flow} />
          )}
        </>
      )}
    </section>
  );
}
