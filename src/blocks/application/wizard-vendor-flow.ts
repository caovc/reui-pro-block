import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

type Issue = { step: number; field: string; message: string };

export function useLocalWizard<T extends object>(
  create: () => T,
  validate: (draft: T, through: number) => Issue | null,
  start: number,
  delay: number,
) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(create);
  const [step, setStep] = useState(start);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [status, setStatus] = useState<"editing" | "pending" | "complete">("editing");

  useEffect(() => {
    if (status !== "pending") return;
    const timer = window.setTimeout(() => {
      setStatus("complete");
      requestAnimationFrame(() => panel.current?.focus());
    }, delay);
    return () => window.clearTimeout(timer);
  }, [delay, status]);

  // Field requests follow a row edit or validation. Apply each one as
  // React commits the new controls, before a later keystroke can move focus.
  const pendingField = useRef<string | null>(null);
  useLayoutEffect(() => {
    const key = pendingField.current;
    if (key === null) return;
    pendingField.current = null;
    const target = document.getElementById(id + "-" + key);
    target?.focus();
    target?.scrollIntoView({ block: "nearest" });
  });

  function focusField(field: string) {
    pendingField.current = field;
  }

  function field(key: string) {
    return {
      id: id + "-" + key,
      "aria-invalid": issue?.field === key || undefined,
      "aria-describedby": issue?.field === key ? id + "-error" : undefined,
    };
  }

  function update(patch: Partial<T>) {
    if (status !== "editing") return;
    setDraft((current) => ({ ...current, ...patch }));
    setIssue(null);
  }

  function go(next: number, focus = false) {
    if (status !== "editing") return;
    setIssue(null);
    setStep(next);
    if (focus) requestAnimationFrame(() => panel.current?.focus());
  }

  function advance() {
    if (status !== "editing") return;
    // The tabs allow direct review. Continue and the final action always check
    // all preceding steps, even when they were skipped.
    const problem = validate(draft, step);
    if (problem) {
      setStep(problem.step);
      setIssue(problem);
      focusField(problem.field);
    } else if (step < 3) {
      go(step + 1, true);
    } else {
      setStatus("pending");
    }
  }

  function reset() {
    setDraft(create());
    setStep(start);
    setStatus("editing");
    setIssue(null);
    requestAnimationFrame(() => panel.current?.focus());
  }

  return {
    draft,
    update,
    field,
    focusField,
    flow: { id, panel, step, issue, status, go, advance, reset },
  };
}
