import type { BlockMeta } from "@/data/types";

const entries = {
  "form-1": "editor-profile",
  "form-2": "editor-checkout",
  "form-3": "editor-invoice",
  "form-4": "editor-auth",
  "form-5": "editor-member",
  "form-6": "editor-verification",
  "form-7": "editor-ticket",
  "form-8": "editor-keys",
  "form-9": "editor-roles",
  "form-10": "editor-customer",
  "form-11": "editor-deployment",
  "form-12": "editor-product",
} as const;
export type EditorModule = (typeof entries)[keyof typeof entries];

export function editorsModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
