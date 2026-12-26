// Reuse the scrollable ReUI c-dialog-3/6 surface with a live step heading and dot footer.
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import { OnboardingSuccess, useOnboarding } from "./onboarding-shared";
import { OnboardingActions, OnboardingNav, OnboardingPanel } from "./onboarding-steps";
import "./onboarding-modal.css";

export default function ModalSetup({ block }: { block: BlockMeta }) {
  const flow = useOnboarding(block);
  const [open, setOpen] = useState(true);
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (open) return;
    // The initial dialog opens without an activator, so explicitly return to Launch.
    const frame = requestAnimationFrame(() => launcher.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <div className="reui-reference grid min-h-svh w-full min-w-0 place-items-center bg-background p-4">
      <h1 className="sr-only">{block.name}</h1>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next && flow.done) flow.reset();
          setOpen(next);
        }}
      >
        <div className="grid min-w-0 justify-items-center gap-4">
          <DialogTrigger asChild>
            <Button variant="outline" type="button" ref={launcher}>
              Launch onboarding
            </Button>
          </DialogTrigger>
          {flow.done && !open && (
            <p
              role="status"
              className="text-center text-sm text-muted-foreground [overflow-wrap:anywhere]"
            >
              {flow.values.workspace} is ready in this preview. No invitations were sent.
            </p>
          )}
        </div>
        <DialogSurface
          id={5}
          initialFocus={() => heading.current?.focus({ preventScroll: true })}
          title={
            <span
              ref={heading}
              tabIndex={-1}
              className="block text-base font-semibold outline-none"
            >
              {flow.done ? "Setup complete" : flow.current.title}
            </span>
          }
          description={
            flow.done ? "Your workspace is ready in this preview." : flow.current.description
          }
          className="reui-reference onboarding-modal"
          footer={
            !flow.done && (
              <>
                <OnboardingNav flow={flow} mode="dots" className="mx-auto w-fit sm:mx-0" />
                <OnboardingActions flow={flow} hideSkip className="sm:w-auto" />
              </>
            )
          }
        >
          {flow.done ? (
            <OnboardingSuccess flow={flow} onOpen={() => setOpen(false)} />
          ) : (
            <OnboardingPanel flow={flow} hideHeading className="sm:min-h-[21.5rem]" />
          )}
        </DialogSurface>
      </Dialog>
    </div>
  );
}
