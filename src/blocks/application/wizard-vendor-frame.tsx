// Both three-step demos use the free ReUI Frame and Stepper, including tab
// keyboard navigation. Each draft lives only for the lifetime of its form.
import { ArrowLeft, ArrowRight, Check, CircleAlert, Flag, Send } from "lucide-react";
import type { ReactNode } from "react";
import type { useLocalWizard } from "./wizard-vendor-flow";
import { Alert, AlertDescription } from "@/components/reui/alert";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type WizardProps = {
  name: string;
  title: string;
  description: ReactNode;
  badge?: ReactNode;
  steps: { title: string; hint: string }[];
  flow: ReturnType<typeof useLocalWizard>["flow"];
  children: ReactNode;
  stacked?: boolean;
  resetLabel: string;
  submitLabel: string;
};

export function WizardFrame({
  name,
  title,
  description,
  badge,
  steps,
  flow,
  children,
  stacked = false,
  resetLabel,
  submitLabel,
}: WizardProps) {
  const { id, panel, step, issue, status, go, advance, reset } = flow;
  const busy = status === "pending";
  const done = status === "complete";
  return (
    <div className="min-h-svh min-w-0 p-4 sm:p-10">
      <form
        className={cn("mx-auto min-w-0 text-sm", stacked ? "max-w-4xl" : "max-w-2xl")}
        aria-label={name}
        autoComplete="off"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          advance();
        }}
      >
        <Frame>
          <FrameHeader className="flex-row items-center justify-between gap-2 px-4 py-1.5">
            <div className="min-w-0">
              <FrameTitle>{title}</FrameTitle>
              <FrameDescription>{description}</FrameDescription>
            </div>
            {badge}
          </FrameHeader>
          <FramePanel className="p-0">
            <Stepper
              aria-label={title + " steps"}
              value={step}
              onValueChange={(next) => go(next)}
              indicators={{ completed: <Check className="size-3.5" /> }}
              className={cn("border-b p-4", stacked && "sm:py-6")}
            >
              <StepperNav>
                {steps.map(({ title: label, hint }, index) => (
                  <StepperItem
                    key={label}
                    step={index + 1}
                    completed={done}
                    disabled={done || busy}
                    className={stacked ? "relative min-w-0 flex-1" : undefined}
                  >
                    <StepperTrigger
                      type="button"
                      aria-label={label}
                      id={id + "-tab-" + (index + 1)}
                      aria-controls={id + "-panel-" + (index + 1)}
                      className={cn("gap-2", stacked && "flex-col rounded-md")}
                    >
                      <StepperIndicator className="border border-border data-[state=active]:border-dashed data-[state=active]:border-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground">
                        {index + 1}
                      </StepperIndicator>
                      <div className={stacked ? "text-center" : "hidden sm:block"}>
                        <StepperTitle className="max-[360px]:text-xs">{label}</StepperTitle>
                        {stacked && (
                          <StepperDescription className="mt-0.5 hidden text-xs sm:block">
                            {hint}
                          </StepperDescription>
                        )}
                      </div>
                    </StepperTrigger>
                    {index + 1 < steps.length && (
                      <StepperSeparator
                        className={cn(
                          "data-[state=completed]:bg-primary",
                          stacked
                            ? "pointer-events-none absolute top-3 left-[calc(50%+18px)] m-0 w-[calc(100%-36px)]"
                            : "mx-2 bg-border",
                        )}
                      />
                    )}
                  </StepperItem>
                ))}
              </StepperNav>
            </Stepper>
            <div
              ref={panel}
              id={id + "-panel-" + step}
              role="tabpanel"
              aria-labelledby={id + "-tab-" + step}
              aria-busy={busy}
              tabIndex={-1}
              className="min-w-0 space-y-4 p-4 outline-none"
            >
              {issue && (
                <Alert variant="destructive" id={id + "-error"}>
                  <CircleAlert />
                  <AlertDescription>{issue.message}</AlertDescription>
                </Alert>
              )}
              <fieldset disabled={busy} className="min-w-0">
                {children}
              </fieldset>
            </div>
          </FramePanel>
          <FrameFooter
            className={cn(
              "gap-3 px-4 pt-1.5 pb-2",
              stacked ? "sm:flex-row sm:items-center" : "flex-row items-center",
            )}
          >
            {!done && (
              <span
                className={cn(
                  "text-muted-foreground",
                  !stacked && "hidden items-center gap-1.5 sm:flex",
                )}
              >
                {stacked ? (
                  "Step " + step + " of " + steps.length + ": "
                ) : (
                  <Flag className="size-4" />
                )}
                {steps[step - 1].hint}
              </span>
            )}
            <div
              className={cn("flex flex-wrap justify-end gap-2 sm:ml-auto", !stacked && "ml-auto")}
            >
              {done ? (
                <Button type="button" onClick={reset}>
                  {resetLabel}
                </Button>
              ) : (
                <>
                  {step > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => go(step - 1, true)}
                      className={stacked ? "max-sm:flex-1" : undefined}
                    >
                      <ArrowLeft />
                      Previous
                    </Button>
                  )}
                  <Button
                    type="submit"
                    disabled={busy}
                    aria-busy={busy}
                    className={stacked ? "max-sm:flex-1" : undefined}
                  >
                    {busy ? <Spinner aria-hidden /> : step === steps.length && stacked && <Send />}
                    {step === steps.length ? submitLabel : stacked ? "Continue" : "Next Step"}
                    {step < steps.length && <ArrowRight />}
                  </Button>
                </>
              )}
            </div>
          </FrameFooter>
        </Frame>
      </form>
    </div>
  );
}
