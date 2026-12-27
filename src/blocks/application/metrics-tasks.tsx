import { useEffect, useState } from "react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Progress } from "@/components/ui/progress";
import type { BlockProps } from "@/data/types";
import { Choice } from "../data/grid-advanced-shared";
import { fill } from "./metrics-gauge-model";
import { estimateWork, taskPeriods } from "./metrics-tasks-model";

const buckets = [
  { name: "Backlog", field: "backlog", color: "text-emerald-600 dark:text-emerald-400" },
  { name: "In Progress", field: "active", color: "text-amber-600 dark:text-amber-400" },
  { name: "In Review", field: "review", color: "text-indigo-500 dark:text-indigo-400" },
] as const;

// ReUI c-progress-2 with the project's controlled c-select-1 range picker.
export default function TaskProgress({ block }: BlockProps) {
  const [period, setPeriod] = useState("This Month");
  const [ready, setReady] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setReady(true), 500);
    return () => window.clearTimeout(timer);
  }, [ready]);

  const tasks = taskPeriods.find(({ label }) => label === period) ?? taskPeriods[1];
  const total = tasks.done + tasks.backlog + tasks.active + tasks.review;
  const completion = fill({ value: tasks.done, total });

  return (
    <section aria-label={block.name} className="p-4 min-[384px]:p-10 md:p-20">
      <Frame className="mx-auto max-w-md">
        <FramePanel>
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold min-[384px]:text-base">Tasks Overview</h2>
            <Choice
              label="Task period"
              className="w-28 min-[384px]:w-32"
              value={period}
              options={taskPeriods.map(({ label }) => label)}
              onChange={(next) => {
                setPeriod(next);
                setReady(true);
              }}
            />
          </header>
          <div aria-live="polite" aria-atomic="true">
            <div className="mt-5 space-y-1">
              <div className="flex justify-between text-sm font-medium text-muted-foreground">
                <span>Tasks Done</span>
                <span>{tasks.done.toLocaleString("en-US")}</span>
              </div>
              <Progress
                value={ready ? completion : 13}
                aria-label="Tasks done"
                aria-valuetext={tasks.done + " of " + total + " tasks done"}
                className="motion-reduce:**:data-[slot=progress-indicator]:transition-none"
              />
            </div>
            <dl className="mt-11 grid grid-cols-3 gap-2.5">
              {buckets.map(({ name, field, color }) => (
                <div
                  key={field}
                  className="flex flex-col-reverse items-center justify-end gap-1 rounded-lg bg-muted/60 px-1 py-3.5 text-center"
                >
                  <dt className="text-xs">{name}</dt>
                  <dd className={"text-lg font-semibold " + color}>{tasks[field]}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-center text-xs text-muted-foreground">
              AI prediction to finish all tasks:{" "}
              <span className="font-semibold text-foreground">{estimateWork(tasks)}</span>
              <span className="sr-only"> (local estimate)</span>
            </p>
          </div>
        </FramePanel>
      </Frame>
    </section>
  );
}
