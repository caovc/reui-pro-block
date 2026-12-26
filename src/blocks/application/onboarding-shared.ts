import { useEffect, useId, useRef, useState } from "react";
import type { BlockMeta } from "@/data/types";
import {
  advanceSetup,
  canVisit,
  checkSetup,
  hasSkip,
  setupSteps,
  startSetup,
  type SetupValues,
} from "./onboarding-model";
export { OnboardingSuccess } from "./onboarding-shared-success";

export function useOnboarding(block: BlockMeta) {
  const variant = Number(block.id.split("-").at(-1));
  const uid = useId();
  const [state, setState] = useState(() => startSetup(variant));
  const { values, step, done } = state;
  const steps = setupSteps(variant);
  const current = steps[step - 1];
  const panelRef = useRef<HTMLDivElement>(null);
  const focusRequest = useRef<number>(0);
  const issue = checkSetup(current.id, values);

  useEffect(() => {
    const url = values.avatar;
    return () => {
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [values.avatar]);
  useEffect(() => () => cancelAnimationFrame(focusRequest.current), []);

  function focus() {
    cancelAnimationFrame(focusRequest.current);
    focusRequest.current = requestAnimationFrame(() => {
      const panel = panelRef.current;
      const invalid = panel?.querySelector<HTMLElement>(
        '[aria-invalid="true"]:not([disabled]),[data-onboarding-agent]',
      );
      (invalid ?? panel)?.focus();
    });
  }
  function patch(change: Partial<SetupValues>) {
    setState((previous) => ({ ...previous, values: { ...previous.values, ...change } }));
  }
  function go(target: number) {
    if (!canVisit(variant, step, target, done)) return;
    setState((previous) => ({ ...previous, step: target, done: false, attempted: false }));
    focus();
  }
  function advance(skip = false) {
    setState((previous) => advanceSetup(variant, previous, skip));
    focus();
  }
  function reset() {
    setState(startSetup(variant));
    focus();
  }
  return {
    uid,
    variant,
    step,
    steps,
    id: current.id,
    current,
    values,
    done,
    panelRef,
    patch,
    go,
    reset,
    canNext: !issue,
    canSkip: hasSkip(variant, step),
    error: state.attempted ? issue : undefined,
    back: () => go(step - 1),
    next: () => advance(),
    skip: () => advance(true),
  };
}
export type OnboardingFlow = ReturnType<typeof useOnboarding>;
