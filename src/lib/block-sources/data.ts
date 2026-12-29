import { shared } from "./shared";

// Include the other families' helpers imported by this entry. The inventory
// test compares the complete dependency graph under both UI foundations.
const sources = import.meta.glob<string>(
  [
    "/src/blocks/data/**/*.{ts,tsx,css}",
    "/src/blocks/application/board-{definition,model}.ts",
    "/src/blocks/application/board-ui.tsx",
    "/src/blocks/application/empty-variants/first-run/csv.ts",
    "/src/blocks/commerce/product-carousels.tsx",
    "/src/blocks/commerce/wishlist-artwork.ts",
    "/src/templates/business/surge-free/date-selector.tsx",
    "/src/blocks/application/{editor,wizard}-invoice-model.ts",
    "/src/blocks/application/{history-files,wizard-invites-model,dash-shared-csv,dash-shared-range-model}.ts",
    "/src/blocks/application/{dash-shared,metrics-gauge-menu,preferences-keys-confirm}.tsx",
    "/src/blocks/application/{dash-shared-range,metrics-overview-actions,technical-inspector,wizard-billing-fields}.tsx",
    "/src/blocks/application/metrics-overview-model.ts",
    "/src/blocks/application/navbar-variants/toolbars/download.ts",
    "/src/blocks/application/empty-variants/team-setup/free/use-copy-to-clipboard.ts",
  ],
  { query: "?raw", import: "default", eager: true },
);

export default { ...shared, ...sources };
