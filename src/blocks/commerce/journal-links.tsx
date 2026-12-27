import { createContext, useContext, type MouseEventHandler } from "react";
import type { Destination } from "./journal-model";

export type JournalLink = (target: Destination) => {
  href: string;
  onClick: MouseEventHandler<HTMLAnchorElement>;
};
export const JournalLinks = createContext<JournalLink | null>(null);

export function useJournalLink() {
  const to = useContext(JournalLinks);
  if (!to) throw new Error("Journal links need a journal view.");
  return to;
}
