import { useCallback, useEffect, useReducer } from "react";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import { initialTour, updateTour, type PauseReason } from "./explainer-playback-model";

export function usePlayback(count: number, dwell: number, lastDwell = dwell) {
  const [state, dispatch] = useReducer(updateTour, { count, dwell, lastDwell }, initialTour);
  const motionPolicy = useMotionPolicy();
  const pause = useCallback((reason: PauseReason, active: boolean) => {
    dispatch({ type: "pause", reason, active, now: Date.now() });
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => pause("motion", motionPolicy || preference.matches);
    const syncVisibility = () => pause("hidden", document.hidden);
    syncPreference();
    syncVisibility();
    preference.addEventListener("change", syncPreference);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [motionPolicy, pause]);

  useEffect(() => {
    if (state.deadline === null) return;
    const timer = window.setTimeout(
      () => {
        dispatch({ type: "tick", now: Date.now() });
      },
      Math.max(0, state.deadline - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [state.deadline]);

  return {
    state,
    pause,
    select: (index: number) => dispatch({ type: "select", index, now: Date.now() }),
  };
}
