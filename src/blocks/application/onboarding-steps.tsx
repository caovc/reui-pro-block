// Free ReUI c-stepper-12 / c-stepper-13 patterns with one controlled flow
// for progress strips, vertical sidebars and the compact dialog navigation.
import { useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Rocket } from "lucide-react";
import { Badge } from "@/components/reui/badge";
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
import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { OnboardingFields } from "./onboarding-fields";
import { canVisit } from "./onboarding-model";
import type { OnboardingFlow } from "./onboarding-shared";

type Props = { flow: OnboardingFlow; className?: string };

const wideScreen = "(min-width: 64rem)";
function watchWidth(listener: () => void) {
  const query = window.matchMedia(wideScreen);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const labels = [
  "Basic profile details.",
  "Tune starter views.",
  "Optional discovery source.",
  "Name the workspace.",
  "Pick first workflows.",
  "Add teammates.",
];
const darkLabels = [
  "Identity and timezone.",
  "Role and use case.",
  "Discovery source.",
  "Workspace details.",
  "First workflows.",
  "Optional teammates.",
];

export function OnboardingNav({
  flow,
  mode,
  className,
}: Props & { mode: "sidebar" | "dark" | "pills" | "bar" | "dots" }) {
  const wide = useSyncExternalStore(
    watchWidth,
    () => window.matchMedia(wideScreen).matches,
    () => false,
  );
  const dark = mode === "dark";
  const rail = dark || mode === "sidebar";
  const vertical = rail && wide;
  const dots = mode === "dots";
  const bar = mode === "bar" || mode === "pills";
  return (
    <Stepper
      value={flow.step}
      onValueChange={flow.go}
      aria-label="Setup progress"
      orientation={vertical ? "vertical" : "horizontal"}
      indicators={{ completed: <Check className="size-3" /> }}
      className={cn(
        "flex min-w-0",
        bar && "overflow-hidden bg-muted",
        mode === "bar" && "h-1",
        mode === "pills" && "h-1.5 rounded-full",
        className,
      )}
    >
      <StepperNav
        className={cn("w-full", vertical ? "gap-0" : "items-center", dots && "justify-center")}
      >
        {flow.steps.map(({ label }, index) => {
          const active = flow.step === index + 1;
          const filled = flow.step >= index + 1;
          return (
            <StepperItem
              key={label}
              step={index + 1}
              completed={flow.done}
              disabled={!canVisit(flow.variant, flow.step, index + 1, flow.done)}
              className={cn(
                "min-w-0",
                bar && "h-full flex-1",
                dots && "not-last:flex-none",
                vertical && "relative w-full items-start not-last:flex-none",
              )}
            >
              <StepperTrigger
                id={flow.uid + "-tab-" + index}
                type="button"
                aria-label={label}
                aria-controls={flow.uid + "-panel"}
                className={cn(
                  "disabled:opacity-100",
                  vertical &&
                    "min-h-8 w-full items-start justify-start gap-2.5 rounded-lg text-left",
                  vertical && index !== flow.steps.length - 1 && "mb-4",
                  bar && "size-full rounded-none transition-colors motion-reduce:transition-none",
                  bar && filled && "bg-primary",
                  dots && "h-4 w-3 justify-center",
                )}
              >
                {bar ? (
                  <span className="sr-only">{label}</span>
                ) : dots ? (
                  <span
                    className={cn(
                      "size-1.5 rounded-full bg-foreground/10",
                      active && "size-2 bg-foreground",
                      filled && !active && "bg-foreground/40",
                    )}
                  />
                ) : (
                  <StepperIndicator
                    className={cn(
                      "size-5 text-[11px]",
                      dark &&
                        "size-4.5 border border-white/35 bg-transparent text-white data-[state=inactive]:bg-transparent data-[state=inactive]:text-transparent data-[state=active]:border-white/70 data-[state=active]:bg-transparent data-[state=completed]:bg-white data-[state=completed]:text-black",
                    )}
                  >
                    {dark ? (
                      <span className={cn("block size-1.5 rounded-full", active && "bg-white")} />
                    ) : (
                      index + 1
                    )}
                  </StepperIndicator>
                )}
                {vertical && (
                  <div className="space-y-0.5 pt-1">
                    <StepperTitle className={cn("text-[13px]", dark && "text-white")}>
                      {label}
                    </StepperTitle>
                    <StepperDescription className={cn("text-xs", dark && "text-white/60")}>
                      {(dark ? darkLabels : labels)[index]}
                    </StepperDescription>
                  </div>
                )}
              </StepperTrigger>
              {rail && index !== flow.steps.length - 1 && (
                <StepperSeparator
                  className={cn(
                    "bg-border",
                    dark && "bg-white/25",
                    !dark && "data-[state=completed]:bg-primary",
                    vertical
                      ? "absolute top-6 left-2.5 m-0 -translate-x-1/2 group-data-[orientation=vertical]/stepper-nav:h-[calc(100%-1.75rem)]"
                      : "mx-1.5",
                    vertical && dark && "left-2.25",
                  )}
                />
              )}
            </StepperItem>
          );
        })}
      </StepperNav>
    </Stepper>
  );
}

export function OnboardingPanel({
  flow,
  className,
  hideHeading,
  optionalBadge,
  children,
}: Props & { hideHeading?: boolean; optionalBadge?: boolean; children?: ReactNode }) {
  const { panelRef, current } = flow;
  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="tabpanel"
      aria-label={current.label}
      id={flow.uid + "-panel"}
      className={cn("grid min-w-0 grid-cols-1 content-start gap-9 text-sm outline-none", className)}
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.key !== "Enter")
          return;
        const target = event.target;
        if (
          !(target instanceof HTMLInputElement) ||
          !event.currentTarget.contains(target) ||
          target.getAttribute("role") === "combobox" ||
          !["email", "text", "url"].includes(target.type)
        )
          return;
        event.preventDefault();
        flow.next();
      }}
    >
      {!hideHeading && (
        <div className="space-y-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2
              className={cn(
                "text-xl font-semibold leading-snug",
                flow.variant === 5 && "text-base",
                flow.variant === 9 && "sm:text-2xl",
                [1, 2, 3].includes(flow.variant) && "sm:text-[22px]",
              )}
            >
              {current.title}
            </h2>
            {optionalBadge && current.optional && (
              <Badge variant="secondary" size="sm">
                Optional
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{current.description}</p>
        </div>
      )}
      {children ?? <OnboardingFields flow={flow} />}
      {children && flow.error && <FieldError>{flow.error.message}</FieldError>}
    </div>
  );
}

export function OnboardingActions({
  flow,
  className,
  hideBack,
  hideSkip,
  nextLabel,
  backLabel,
  finishLabel,
  children,
}: Props & {
  hideBack?: boolean;
  hideSkip?: boolean;
  nextLabel?: string;
  backLabel?: string;
  finishLabel?: string;
  children?: ReactNode;
}) {
  const last = flow.step === flow.steps.length;
  const row = flow.variant === 6 || flow.variant === 8 || flow.variant === 9;
  const modal = flow.variant === 5;
  const skip = !hideSkip && flow.canSkip;
  const prev = !hideBack && flow.step > 1;
  const action = (
    <Button
      type="button"
      className={cn(
        !row && !modal && "w-full",
        modal && "flex-1 sm:flex-none",
        row && "max-[360px]:px-2 max-[360px]:text-xs",
      )}
      onClick={flow.next}
    >
      {last && !row && <Rocket className="size-3.5" />}
      {last
        ? (finishLabel ?? (row ? "Get started" : "Create workspace"))
        : (nextLabel ?? (flow.variant === 6 ? "Next step" : "Continue"))}
      {!last && (row || modal) && <ArrowRight className="size-3.5 max-[350px]:hidden" />}
    </Button>
  );
  const skipButton = skip && (
    <Button
      type="button"
      variant={row ? "ghost" : "secondary"}
      className={cn(row && "max-[360px]:px-2 max-[360px]:text-xs")}
      onClick={flow.skip}
    >
      Skip
    </Button>
  );
  return (
    <div
      className={cn(
        "flex min-w-0 gap-2",
        row
          ? "w-full flex-wrap items-center justify-end"
          : modal
            ? "w-full items-center justify-end"
            : "w-full flex-col",
        className,
      )}
    >
      {prev && (
        <Button
          type="button"
          variant="outline"
          className={cn(row && "mr-auto max-[360px]:px-2 max-[360px]:text-xs")}
          onClick={flow.back}
        >
          <ArrowLeft className="size-3.5 max-[350px]:hidden" />
          {backLabel ?? (row ? "Previous" : "Back")}
        </Button>
      )}
      {children}
      {row && skipButton}
      {action}
      {!row && skipButton}
    </div>
  );
}
