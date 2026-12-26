import { shared } from "./shared";

// Include the other families' helpers imported by this entry. The inventory
// test compares the complete dependency graph under both UI foundations.
const sources = import.meta.glob<string>(
  [
    "/src/blocks/data/**/*.{ts,tsx,css}",
    "/src/blocks/application/empty-variants/team-setup/free/use-copy-to-clipboard.ts",
  ],
  { query: "?raw", import: "default", eager: true },
);

export default { ...shared, ...sources };
