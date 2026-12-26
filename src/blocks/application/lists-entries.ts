import type { BlockMeta } from "@/data/types";

const entries = {
  "list-1": "list-orders",
  "list-2": "list-capital",
  "list-3": "list-capital",
  "list-4": "list-portfolio",
  "list-5": "list-transactions",
  "list-6": "list-transactions",
  "list-7": "list-transactions",
  "list-8": "list-directory",
  "list-9": "list-directory",
  "list-10": "list-companies",
  "list-11": "list-companies",
} as const;
export type ListModule = (typeof entries)[keyof typeof entries];

export function listsModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
