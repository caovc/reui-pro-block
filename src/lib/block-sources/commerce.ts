import { shared } from "./shared";

// Include the other families' helpers imported by this entry. The inventory
// test compares the complete dependency graph under both UI foundations.
const sources = import.meta.glob<string>(
  [
    "/src/blocks/commerce/**/*.{ts,tsx,css}",
    "/src/blocks/application/nested-dialog-escape.ts",
    "/src/blocks/application/{editor-member-model,wizard-invites-model}.ts",
    "/src/blocks/application/dialog-variants/first-run/{first-run.css,free/dialog-surface.tsx}",
    "/src/blocks/application/empty-variants/team-setup/free/use-copy-to-clipboard.ts",
  ],
  { query: "?raw", import: "default", eager: true },
);

export default { ...shared, ...sources };
