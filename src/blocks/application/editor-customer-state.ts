import { useId, useState } from "react";

export type EntryErrors<T> = Partial<Record<keyof T, string>>;

export function useEntry<T extends object>(initial: T, validate: (value: T) => EntryErrors<T>) {
  const prefix = useId();
  const [draft, setDraft] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const errors: EntryErrors<T> = attempted ? validate(draft) : {};
  const id = (key: keyof T) => prefix + "-" + String(key);

  function check() {
    const first = Object.keys(validate(draft))[0] as keyof T | undefined;
    setAttempted(true);
    if (first === undefined) return true;
    requestAnimationFrame(() => {
      const control = document.getElementById(id(first));
      control?.focus();
      control?.scrollIntoView({ block: "nearest" });
    });
    return false;
  }

  function update(change: Partial<T>) {
    setDraft((record) => ({ ...record, ...change }));
  }

  function restore(record: T) {
    setDraft(record);
    setAttempted(false);
  }

  function input(key: keyof T) {
    return {
      id: id(key),
      "aria-invalid": errors[key] ? true : undefined,
      "aria-describedby": errors[key] ? id(key) + "-error" : undefined,
    };
  }

  function row(key: keyof T) {
    return { control: id(key), error: errors[key] };
  }

  return { draft, check, update, restore, input, row };
}
