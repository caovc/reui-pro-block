// Vertical navigation uses the shared ReUI c-stepper-13 adaptation. The light
// layout wraps the form in ReUI Frame. The dark rail keeps its own contrast.
import { BrandMark } from "@/components/brand-mark";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { BlockMeta } from "@/data/types";
import { OnboardingSuccess, useOnboarding, type OnboardingFlow } from "./onboarding-shared";
import { OnboardingActions, OnboardingNav, OnboardingPanel } from "./onboarding-steps";
import { SidebarArt } from "./onboarding-sidebar-art";

function Guide({ help = false }: { help?: boolean }) {
  const title = help ? "Help Center" : "Terms of Service";
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="link"
          className="h-auto p-0 text-xs font-normal text-white/70 hover:text-white"
        >
          {title}
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {help ? "Getting started with Bricklane" : "Using this local workspace preview"}
          </DialogDescription>
        </DialogHeader>
        {help ? (
          <ol className="list-decimal space-y-3 ps-5 text-sm">
            <li>Choose a name and role for your profile. You can add a local photo.</li>
            <li>
              Name your workspace and choose at least one goal. Use a completed step to go back and
              make changes.
            </li>
            <li>Use sample addresses for invites or clear the fields to continue without them.</li>
          </ol>
        ) : (
          <div className="grid gap-3 text-sm">
            <p>Use sample details and only upload images you have permission to use.</p>
            <p>
              Setup runs on this page. It does not create a hosted workspace, send invitations or
              subscribe you to updates.
            </p>
            <p>Reloading the preview clears your setup.</p>
          </div>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button">Return to setup</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Rail({ flow, dark }: { flow: OnboardingFlow; dark: boolean }) {
  return (
    <aside
      aria-label="Setup navigation"
      className={
        dark
          ? "relative isolate flex min-w-0 flex-col justify-between gap-5 overflow-hidden rounded-2xl bg-neutral-950 px-5 pt-6 pb-4 text-white lg:min-h-[calc(100svh-2.5rem)]"
          : "relative -mx-3 flex min-w-0 flex-col gap-5 border-b px-5 pt-2.5 pb-4 lg:mx-0 lg:grid lg:border-b-0 lg:px-1 lg:min-h-[calc(100svh-3rem)] lg:grid-rows-[1fr_auto_1fr] lg:items-start lg:py-1.5"
      }
    >
      {dark && <SidebarArt kind="globe" />}
      <div className="relative flex items-center gap-2 text-sm font-medium">
        <BrandMark className={dark ? "size-7 [--background:#0a0a0a]" : "size-7"} />
        Bricklane
      </div>
      <div className="relative grid min-w-0 grid-cols-1 gap-2">
        <div className="flex items-center justify-between gap-2 text-xs lg:sr-only">
          <span className="font-medium">{flow.current.label}</span>
          <span className={dark ? "text-white/65" : "text-muted-foreground"}>
            Step {flow.step} of {flow.steps.length}
          </span>
        </div>
        <OnboardingNav flow={flow} mode={dark ? "dark" : "sidebar"} />
      </div>
      {dark && (
        <div className="relative flex flex-wrap items-center justify-between gap-2 pt-3">
          <Guide />
          <Guide help />
        </div>
      )}
    </aside>
  );
}

function FormBody({ flow, dark }: { flow: OnboardingFlow; dark: boolean }) {
  return (
    <div
      className={
        dark
          ? "mx-auto flex w-full min-w-0 max-w-md flex-col gap-10 px-2 pt-4 pb-11 lg:min-h-[35rem] lg:px-0 lg:pb-0"
          : "mx-auto flex w-full min-w-0 max-w-md flex-1 flex-col gap-10"
      }
    >
      {flow.done ? (
        <OnboardingSuccess flow={flow} />
      ) : (
        <>
          <OnboardingPanel flow={flow} />
          <OnboardingActions flow={flow} className="mt-auto" />
        </>
      )}
    </div>
  );
}

export default function SidebarSetup({ block }: { block: BlockMeta }) {
  const flow = useOnboarding(block);
  const dark = block.id === "onboarding-3";
  return (
    <div
      className={
        dark
          ? "reui-reference grid min-h-svh w-full min-w-0 grid-cols-1 items-center gap-14 bg-background p-4 lg:grid-cols-[19.5rem_minmax(0,1fr)] lg:items-stretch lg:gap-10 lg:p-5"
          : "reui-reference relative isolate grid min-h-svh w-full min-w-0 grid-cols-1 grid-rows-[auto_1fr] gap-3 bg-background p-3 lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-1 lg:gap-6 lg:bg-muted/20 lg:p-6"
      }
    >
      <h1 className="sr-only">{block.name}</h1>
      {!dark && <SidebarArt kind="wave" />}
      <Rail flow={flow} dark={dark} />
      {dark ? (
        <div className="flex min-w-0 items-center">
          <FormBody flow={flow} dark />
        </div>
      ) : (
        <Frame variant="ghost" className="min-w-0 p-1.5">
          <FramePanel className="flex min-w-0 flex-col px-5 py-8 sm:px-8 sm:py-12 lg:py-24">
            <FormBody flow={flow} dark={false} />
          </FramePanel>
        </Frame>
      )}
    </div>
  );
}
