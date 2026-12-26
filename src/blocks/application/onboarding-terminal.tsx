import { CircleCheck, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Frame } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import { Switch } from "@/components/ui/switch";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import { AgentPanel } from "./onboarding-agent-setup";
import { useOnboarding, type OnboardingFlow } from "./onboarding-shared";
import { OnboardingActions, OnboardingNav } from "./onboarding-steps";

function WorkspaceSettings({ flow }: { flow: OnboardingFlow }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(flow.values.workspace);
  const [updates, setUpdates] = useState(flow.values.updates);
  const formId = flow.uid + "-settings";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setName(flow.values.workspace);
          setUpdates(flow.values.updates);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger
        type="button"
        className="cursor-pointer text-foreground underline underline-offset-4"
      >
        workspace settings
      </DialogTrigger>
      <DialogSurface
        id={8}
        title="Workspace settings"
        description="Changes apply to this local setup only."
        className="dark [&_.refined-dialog-header]:p-4 [&_.refined-dialog-body]:px-4 [&_.refined-dialog-footer]:p-4"
        footer={
          <>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" form={formId} disabled={!name.trim()}>
              Save changes
            </Button>
          </>
        }
      >
        <form
          id={formId}
          className="grid min-w-0 grid-cols-1 gap-5"
          autoComplete="off"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return;
            flow.patch({ workspace: name.trim(), updates });
            setOpen(false);
          }}
        >
          <Field>
            <FieldLabel htmlFor={formId + "-name"}>Workspace name</FieldLabel>
            <Input
              id={formId + "-name"}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
              aria-invalid={!name.trim()}
            />
            {!name.trim() && <FieldError>Enter a workspace name.</FieldError>}
          </Field>
          <Field orientation="horizontal">
            <FieldLabel htmlFor={formId + "-updates"}>Product updates and tips</FieldLabel>
            <Switch id={formId + "-updates"} checked={updates} onCheckedChange={setUpdates} />
          </Field>
        </form>
      </DialogSurface>
    </Dialog>
  );
}

function TerminalCard({ flow }: { flow: OnboardingFlow }) {
  const body = useRef<HTMLDivElement>(null);
  const reduced = useMotionPolicy();

  useEffect(() => {
    const content = body.current;
    const wrapper = content?.parentElement;
    if (!content || !wrapper || reduced || !window.ResizeObserver) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let last = content.offsetHeight;
    let animation: Animation | undefined;
    // Inspect the content and animate only its parent, so intermediate heights
    // never feed back into the observer or shift the corner decorations.
    const observer = new ResizeObserver(() => {
      const height = content.offsetHeight;
      if (height === last) return;
      const previous = last;
      last = height;
      animation?.cancel();
      if (motion.matches || !wrapper.animate) return;
      animation = wrapper.animate(
        [
          { height: previous + "px", overflow: "clip" },
          { height: height + "px", overflow: "clip" },
        ],
        { duration: 180, easing: "ease-out" },
      );
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }, [reduced]);

  return (
    <Frame
      variant="ghost"
      className="min-w-0 gap-0 rounded-none border border-dashed bg-transparent p-0"
    >
      {["top-0 left-0", "top-0 left-full", "top-full left-0", "top-full left-full"].map(
        (corner) => (
          <Plus
            key={corner}
            aria-hidden
            strokeWidth={1}
            className={cn(
              "pointer-events-none absolute size-4.5 -translate-x-1/2 -translate-y-1/2 text-foreground/60",
              corner,
            )}
          />
        ),
      )}
      <div className="min-w-0">
        <div ref={body} className="min-w-0 p-5 min-[370px]:p-8 sm:px-10 sm:pt-9">
          <AgentPanel flow={flow} />
        </div>
      </div>
    </Frame>
  );
}

export default function TerminalOnboarding({ block }: { block: BlockMeta }) {
  const flow = useOnboarding(block);
  return (
    <div className="reui-reference dark flex min-h-svh w-full min-w-0 flex-col bg-background text-foreground [color-scheme:dark]">
      <h1 className="sr-only">{block.name}</h1>
      <OnboardingNav flow={flow} mode="bar" />
      <header className="flex items-center justify-between gap-3 border-b border-dashed px-6 py-4 sm:px-10">
        <div className="flex items-center gap-2 text-base font-medium tracking-tight">
          <BrandMark className="size-7" />
          <span className="hidden sm:inline">Bricklane</span>
        </div>
        <div
          aria-live="polite"
          className="flex items-center gap-2 text-sm text-muted-foreground tabular-nums"
        >
          {flow.done ? (
            <>
              <CircleCheck className="size-4" />
              Workspace ready
            </>
          ) : (
            "Step " + flow.step + " of " + flow.steps.length
          )}
        </div>
      </header>
      <div className="mx-auto flex w-full min-w-0 max-w-[35rem] flex-1 flex-col justify-center gap-8 px-4 py-8 min-[370px]:px-6">
        <TerminalCard flow={flow} />
        <p className="text-center text-xs leading-5 text-muted-foreground">
          Setup choices can be changed later from <WorkspaceSettings flow={flow} />.
        </p>
      </div>
      {!flow.done && (
        <footer className="sticky bottom-0 z-20 border-t border-dashed bg-background/95 px-4 py-3 backdrop-blur-sm min-[370px]:px-6 sm:py-4">
          <OnboardingActions flow={flow} className="mx-auto max-w-lg" />
        </footer>
      )}
    </div>
  );
}
