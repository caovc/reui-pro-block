import { shared } from "./shared";

// Include the other families' helpers imported by this entry. The inventory
// test compares the complete dependency graph under both UI foundations.
const sources = import.meta.glob<string>(
  [
    "/src/blocks/application/**/*.{ts,tsx,css}",
    "/src/blocks/data/grid-advanced-{merch-review-model,merch-activity-fixtures}.ts",
    "/src/blocks/data/{grid-advanced-shared,grid-base-engine,grid-base-common}.tsx",
    "/src/blocks/data/grid-base-assets.ts",
    "/src/blocks/data/{data-utils,chart-math,bar-chart-utils,sparkline-data,status-tracker-data,grid-advanced-invoice-manager-model}.ts",
    "/src/blocks/data/{grid-advanced-model-grid,status-tracker-primitives,trend-foundation,reui-free-chart-primitives,bar-burn-plots,sparkline-primitives}.tsx",
    "/src/blocks/data/ai-chat-{session,draft,comparison-actions}.{ts,tsx}",
  ],
  { query: "?raw", import: "default", eager: true },
);

export default { ...shared, ...sources };
