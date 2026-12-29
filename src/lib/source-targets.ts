import { facetModule } from "../blocks/commerce/facets-entries.ts";
import type { BlockMeta } from "@/data/types";
import { assistantModule } from "../blocks/data/assistants-entries.ts";
import { solutionModule } from "../blocks/data/solution-entries.ts";
import { marketingModule } from "../blocks/commerce/marketing-entries.ts";
import { formFlowModule } from "../blocks/application/form-flow-entries.ts";
import { planningModule } from "../blocks/application/planning-entries.ts";
import { listsModule } from "../blocks/application/lists-entries.ts";
import { dashboardsModule } from "../blocks/application/dashboards-entries.ts";
import { editorsModule } from "../blocks/application/editors-entries.ts";
import { metricsModule } from "../blocks/application/metrics-entries.ts";
import { preferencesModule } from "../blocks/application/preferences-entries.ts";
import { specializedFormPanel } from "../blocks/application/form-panel.ts";

// These are implementation modules, not the family routers or the generated
// usage example. Keep variant-specific modules ahead of their shared fallback.
// source-files.test.mjs checks the entire catalog against the reachable files.
const application: Record<string, string> = {
  navbar: "workspace",
  dialog: "forms",
  sheet: "forms",
  "empty-state": "planning",
  whiteboard: "whiteboard",
  "rich-text-editor": "editor",
  schedule: "schedule",
};

const shellModules = [
  "standard",
  "standard",
  "standard",
  "mail",
  "hub",
  "standard",
  "environment",
  "inventory",
  "standard",
  "standard",
  "operations",
  "standard",
  "workspaces",
  "workspaces",
  "workspaces",
  "workspaces",
  "productivity",
  "productivity",
  "productivity",
  "productivity",
  "chat-workspace",
  "fleet-hero",
  "fleet-consoles",
  "fleet-consoles",
  "fleet-consoles",
  "fleet-consoles",
  "fleet-consoles",
  "fleet-consoles",
  "fleet-consoles",
  "fleet-consoles",
  "glass-workspace",
  "fleet-consoles",
  "fleet-center",
  "invoice-queue",
  "board-workspace",
  "observability",
];

const cardModules = [
  "tiles",
  "tiles",
  "records",
  "reports",
  "tiles",
  "tiles",
  "records",
  "reports",
  "records",
  "reports",
  "tiles",
  "tiles",
  "tiles",
  "records",
  "records",
  "extended/records",
  "extended/tiles",
  "extended/tiles",
  "extended/records",
  "extended/tiles",
  "extended/tiles",
  "extended/promos",
  "extended/promos",
  "extended/records",
  "extended/metrics",
  "extended/tiles",
  "extended/records",
  "extended/metrics",
  "extended/metrics",
  "final-kpis/tiles",
  "final-kpis/tiles",
  "final-kpis/static",
  "final-kpis/tiles",
  "final-kpis/static",
  "final-kpis/static",
  "final-profiles/metrics",
  "final-profiles/metrics",
  "final-profiles/metrics",
  "final-profiles/resources",
  "final-profiles/metrics",
  "final-profiles/resources",
  "final-profiles/profiles",
  "final-profiles/profiles",
];

const commerce: Record<string, string> = {
  "category-card": "catalog",
  "product-card": "product-cards",
  "product-detail": "product-details",
  "product-grid": "product-grids",
  wishlist: "wishlist-shopping",
  receipt: "transactions",
  coupon: "promotions",
  comparison: "promotions",
  review: "promotions",
  "shop-hero": "promotions",
  faq: "marketing-contact-faq",
  contact: "marketing-contact-faq",
  pricing: "pricing",
};

function paths(family: string, ...modules: string[]) {
  return modules.map((module) => `src/blocks/${family}/${module}.tsx`);
}

/** Candidate implementation files in the same routing order as the previews. */
export function blockImplementationCandidates(block: BlockMeta): string[] {
  const solution = solutionModule(block);
  if (solution) return paths("data", solution, "solutions");
  if (block.id === "solution-map-1") return paths("data", "solution-map-variants/dispatch-map");
  const variant = Number(block.id.split("-").at(-1));
  if (block.id === "solution-dev-ops-7")
    return paths("data", "solution-dev-ops-variants/deploy-board");
  if (block.group === "application") {
    if (block.category === "wizard" || block.category === "onboarding") {
      const flow = formFlowModule(block);
      return flow ? paths("application", flow) : [];
    }
    if (
      block.category === "event-calendar" ||
      block.category === "kanban-board" ||
      block.category === "timeline"
    ) {
      const view = planningModule(block);
      return view ? paths("application", view) : [];
    }
    if (block.category === "list") {
      const view = listsModule(block);
      return view ? paths("application", view) : [];
    }
    if (block.category === "dashboard") {
      const view = dashboardsModule(block);
      return view ? paths("application", view) : [];
    }
    if (block.category === "form") {
      const view = editorsModule(block);
      return view ? paths("application", view) : [];
    }
    if (block.category === "stats") {
      const view = metricsModule(block);
      return view ? paths("application", view) : [];
    }
    if (block.category === "settings" || block.category === "profile") {
      const view = preferencesModule(block);
      if (view) return paths("application", view);
    }
    const panel = specializedFormPanel(block);
    if (panel) {
      // These sheets mount their own inspector or editor. A missing body is
      // an export error even if the shared trigger and shell are present.
      if (block.category === "sheet") return paths("application", panel);
      return [...paths("application", panel, "forms"), "src/blocks/application/form-panel.ts"];
    }
    if (block.category === "rich-text-editor") {
      return [
        ...paths(
          "application",
          "editor",
          "rich-text-toolbar",
          "rich-text-task-item",
          "rich-text-block-actions",
          "rich-text-insert-menu",
        ),
        "src/blocks/application/rich-text-revisions.ts",
        "src/blocks/application/rich-text-suggestion.ts",
        ...(variant === 3 ? paths("application", "rich-text-contract-review") : []),
        ...(variant === 4
          ? [
              ...paths("application", "rich-text-discussion"),
              "src/blocks/application/rich-text-collaboration.ts",
            ]
          : []),
        ...(variant === 5
          ? [
              ...paths("application", "rich-text-assistant"),
              "src/blocks/application/rich-text-assistant-plan.ts",
            ]
          : []),
      ];
    }
    if (block.category === "navbar" && variant >= 12 && variant <= 13) {
      const module = ["marketing", "editor"][variant - 12];
      return paths("application", `navbar-variants/final-bars/${module}`, "workspace");
    }
    if (block.category === "navbar" && variant >= 10 && variant <= 11) {
      const module = ["api", "design"][variant - 10];
      return paths("application", `navbar-variants/developer/${module}`, "workspace");
    }
    if (block.category === "navbar" && variant >= 7 && variant <= 9) {
      const module = ["cms", "marketplace", "repo"][variant - 7];
      return paths("application", `navbar-variants/publishing/${module}`, "workspace");
    }
    if (block.category === "navbar" && variant >= 4 && variant <= 6) {
      const module = ["admin", "workflow", "analytics"][variant - 4];
      return paths("application", `navbar-variants/toolbars/${module}`, "workspace");
    }
    if (block.category === "navbar" && variant <= 3) {
      const module = ["project", "presence", "platform"][variant - 1];
      return paths("application", `navbar-variants/first-run/${module}`, "workspace");
    }
    if (block.category === "app-shell") {
      return paths(
        "application",
        `shells/${shellModules[variant - 1]}`,
        ...([23, 24, 26, 27, 28, 29, 32].includes(variant) ? ["shells/console-canvas"] : []),
        "shells/audited",
      );
    }
    if (block.category === "card") {
      return paths("application", `card-variants/${cardModules[variant - 1]}`, "cards");
    }
    if (block.category === "empty-state" && variant <= 5) {
      const modules = ["data-import", "search", "project", "reports", "brief"];
      return paths("application", `empty-variants/${modules[variant - 1]}`, "planning");
    }
    if (block.category === "empty-state" && variant >= 6 && variant <= 10) {
      const modules = ["launch", "invite", "settings", "invite", "blueprints"];
      return paths("application", `empty-variants/team-setup/${modules[variant - 6]}`, "planning");
    }
    if (block.category === "empty-state" && variant >= 11 && variant <= 14) {
      const modules = ["signals", "exports", "storage", "organizations"];
      return paths(
        "application",
        `empty-variants/workspace-setup/${modules[variant - 11]}`,
        "planning",
      );
    }
    if (block.category === "dialog" && variant >= 1 && variant <= 5) {
      const modules = ["duration", "invites", "cancellation", "checklist", "library"];
      return paths("application", `dialog-variants/first-run/${modules[variant - 1]}`, "forms");
    }
    if (block.category === "dialog" && variant >= 6 && variant <= 10) {
      const modules = ["apps", "support-hub", "invites", "project", "settings"];
      return paths("application", `dialog-variants/workspace/${modules[variant - 6]}`, "forms");
    }
    if (block.category === "dialog" && [11, 12, 13, 14, 16].includes(variant)) {
      const modules: Record<number, string> = {
        11: "finance",
        12: "entry",
        13: "templates",
        14: "consent",
        16: "duplicates",
      };
      return paths("application", `dialog-variants/workspace-final/${modules[variant]}`, "forms");
    }
    if (block.category === "auth") {
      if ([9, 12].includes(variant)) return paths("application", "auth-methods", "auth");
      if ([13, 14].includes(variant)) return paths("application", "auth-access", "auth");
      if ([10, 11, 18].includes(variant)) return paths("application", "auth-review-panels", "auth");
      if ([6, 8].includes(variant)) return paths("application", "auth-editorial", "auth");
      const module = [5, 7].includes(variant)
        ? "auth-growth"
        : [1, 2, 3, 4].includes(variant)
          ? "auth-split"
          : [15, 16, 17, 19, 20].includes(variant)
            ? "auth-centered"
            : "auth";
      return paths("application", module);
    }
    if (block.category === "flow" || block.category === "gantt") {
      return paths(
        "application",
        block.category === "flow" ? "flow-gantt-flow" : "flow-gantt-timeline",
        "planning",
      );
    }
    if (block.id === "schedule-5") return paths("application", "booking-attendance", "schedule");
    if (block.id === "schedule-6") return paths("application", "booking-create", "schedule");
    if (block.id === "schedule-7") return paths("application", "booking-webinar", "schedule");
    if (block.id === "schedule-10") return paths("application", "booking-deadline", "schedule");
    if (block.category === "schedule" && ["schedule-1", "schedule-8"].includes(block.id)) {
      return paths("application", "schedule-agendas", "schedule");
    }
    if (block.id === "schedule-4") {
      return paths("application", "schedule-booking-page", "schedule");
    }
    if (
      block.category === "schedule" &&
      ["schedule-2", "schedule-3", "schedule-9"].includes(block.id)
    ) {
      return [
        ...paths("application", "schedule-booking", "schedule"),
        "src/blocks/application/schedule-booking.css",
      ];
    }
    return paths("application", application[block.category]);
  }
  if (block.group === "ecommerce" || block.group === "marketing") {
    if (block.category === "filter-sidebar") {
      const facet = facetModule(block);
      return facet ? paths("commerce", facet) : [];
    }
    const marketing = marketingModule(block);
    if (marketing) return paths("commerce", marketing, "marketing");
    if (block.category === "pricing" && [3, 6, 7].includes(block.index)) {
      const modules: Record<number, string> = {
        3: "pricing-customer-logos",
        6: "pricing-upgrade-dialog",
        7: "pricing-usage-limit",
      };
      return paths("commerce", modules[block.index], "pricing");
    }
    if (block.category === "pricing" && [4, 5].includes(block.index)) {
      return paths("commerce", "pricing-refined", "pricing");
    }
    if (block.category === "pricing" && block.index <= 2) {
      const modules = ["pricing-seat-stepper", "pricing-plan-comparison", "pricing-per-seat"];
      return paths("commerce", modules[block.index], "pricing");
    }
    if (block.category === "comparison" && [3, 4, 5].includes(block.index)) {
      const module = ["ranked-scorecards", "alternatives-switcher", "compare-builder"][
        block.index - 3
      ];
      return paths(
        "commerce",
        `comparison-variants/followups/${module}`,
        "comparison-variants/followups/index",
      );
    }

    if (block.category === "comparison" && block.index < 3) {
      const module = ["spec-table", "two-product", "buying-guide"][block.index];
      return paths("commerce", `comparison-variants/${module}`, "comparison-variants/index");
    }
    if (block.category === "category-card" && [3, 4, 5].includes(block.index)) {
      const module = ["featured-department", "collection-guides", "seasonal-categories"][
        block.index - 3
      ];
      return paths(
        "commerce",
        `category-card-variants/${module}`,
        "category-card-variants/directory-pages",
      );
    }
    if (block.category === "category-card" && block.index < 3) {
      const module = ["browse-grid", "filterable-collections", "category-carousel"][block.index];
      return paths("commerce", `category-card-variants/${module}`, "category-card-variants/index");
    }
    if (block.category === "shop-hero" && block.index < 3) {
      const module = ["live-cart", "bento", "countdown"][block.index];
      return paths("commerce", `shop-hero-variants/${module}`, "shop-hero-variants/index");
    }
    if (block.category === "shop-hero" && [3, 4].includes(block.index)) {
      const module = block.index === 3 ? "category-shop" : "dual-collections";
      return paths(
        "commerce",
        `shop-hero-variants/${module}`,
        "shop-hero-variants/collection-pages",
      );
    }
    if (block.category === "shop-hero" && [5, 6, 7].includes(block.index)) {
      const module = ["lookbook", "collection-switcher", "collection-quilt"][block.index - 5];
      return paths("commerce", `shop-hero-variants/${module}`, "shop-hero-variants/release-pages");
    }
    if (block.category === "coupon") {
      const module = block.index === 1 ? "grid" : [4, 5].includes(block.index) ? "bars" : "heroes";
      return paths("commerce", `coupon-variants/${module}`, "coupon-variants/index");
    }
    if (block.category === "wishlist") {
      const modules = [
        "wishlist-bulk",
        "wishlist-grid",
        "wishlist-grid",
        "wishlist-boards",
        "wishlist-priority",
        "wishlist-rail",
      ];
      return paths(
        "commerce",
        modules[block.index],
        block.index < 3 ? "wishlist-shopping" : "wishlist-collection-pages",
      );
    }
    if (block.category === "review" && [1, 2, 3].includes(block.index)) {
      const modules = ["review-topic-filter", "review-summary", "review-highlights"];
      return paths("commerce", modules[block.index - 1], "review-list-pages");
    }
    if (block.category === "review" && [0, 4, 5].includes(block.index)) {
      return paths("commerce", "review-carousels", "review-carousel-pages");
    }
    if (block.category === "receipt")
      return paths(
        "commerce",
        block.index < 3 ? "receipt-documents" : "receipt-post-purchase",
        "transactions",
      );
    if (block.category === "checkout") {
      return paths(
        "commerce",
        [2, 3, 5, 6].includes(block.index) ? "checkout-specialized" : "checkout-shared",
      );
    }
    if (block.category === "shopping-cart") {
      return paths("commerce", block.index >= 5 ? "cart-overlays" : "cart-pages");
    }
    return paths("commerce", commerce[block.category]);
  }
  if (block.group === "data-grid") {
    if (block.id === "data-grid-base-9") return paths("data", "grid-base-api-request-logs");
    if (block.id === "data-grid-advanced-7") {
      return [
        ...paths("data", "grid-advanced-fourplex"),
        "src/blocks/data/grid-advanced-fourplex-model.ts",
        "src/blocks/data/grid-advanced-fourplex.css",
        ...paths(
          "data",
          "grid-advanced-shared",
          "grid-advanced-model-grid",
          "grid-advanced-finance-controls",
        ),
      ];
    }
    if (["data-grid-advanced-18", "data-grid-advanced-19"].includes(block.id)) {
      const module =
        block.id === "data-grid-advanced-18"
          ? "grid-advanced-supplier-quality"
          : "grid-advanced-category-forecast";
      const editor = block.id === "data-grid-advanced-18" ? "editors" : "editor";
      return [
        ...paths(
          "data",
          module,
          `${module}-${editor}`,
          "grid-advanced-review-ui",
          "grid-advanced-review-charts",
        ),
        `src/blocks/data/${module}-model.ts`,
        "src/blocks/data/grid-advanced-review.css",
      ];
    }
    if (block.id === "data-grid-advanced-20") {
      const module = "grid-advanced-scaleup-index";
      return [
        ...paths("data", module),
        `src/blocks/data/${module}-model.ts`,
        `src/blocks/data/${module}.css`,
      ];
    }
    if (block.id === "data-grid-advanced-21") {
      const module = "grid-advanced-sales-target";
      return [
        ...paths("data", module, `${module}-cells`, `${module}-panels`),
        `src/blocks/data/${module}-model.ts`,
        `src/blocks/data/${module}-view-model.ts`,
        `src/blocks/data/${module}.css`,
      ];
    }
    if (block.id === "data-grid-advanced-27") return paths("data", "grid-advanced-project-budget");
    if (block.id === "data-grid-advanced-28") {
      const module = "grid-advanced-invoice-manager";
      return [
        ...paths("data", module, `${module}-controls`, `${module}-panels`),
        `src/blocks/data/${module}-model.ts`,
        `src/blocks/data/${module}.css`,
      ];
    }
    const planningModules: Record<string, string> = {
      "data-grid-advanced-29": "grid-advanced-family-budget",
      "data-grid-advanced-30": "grid-advanced-inventory-manager",
      "data-grid-advanced-31": "grid-advanced-vendor-sla",
    };
    if (planningModules[block.id]) {
      const module = planningModules[block.id];
      return [
        ...paths("data", module, "grid-advanced-planning-controls"),
        `src/blocks/data/${module}-model.ts`,
        "src/blocks/data/grid-advanced-planning-common.ts",
        "src/blocks/data/grid-advanced-model-grid.tsx",
      ];
    }
    if (["data-grid-advanced-24", "data-grid-advanced-25"].includes(block.id)) {
      const categoryMargin = block.id === "data-grid-advanced-24";
      const module = categoryMargin
        ? "grid-advanced-category-margin"
        : "grid-advanced-brand-scorecard";
      return [
        ...paths("data", module),
        ...(categoryMargin
          ? [
              ...paths("data", `${module}-overview`, `${module}-drivers`),
              `src/blocks/data/${module}-metrics.ts`,
              `src/blocks/data/${module}.css`,
              `src/blocks/data/${module}-overview.css`,
              `src/blocks/data/${module}-drivers.css`,
            ]
          : [
              ...paths("data", `${module}-plots`),
              `src/blocks/data/${module}-metrics.ts`,
              `src/blocks/data/${module}-body.ts`,
              `src/blocks/data/${module}-activity.ts`,
              `src/blocks/data/${module}-format.ts`,
              `src/blocks/data/${module}-tooltip.ts`,
              `src/blocks/data/${module}.css`,
            ]),
        ...paths("data", "grid-advanced-merch-review-ui", "grid-advanced-model-grid"),
        "src/blocks/data/grid-advanced-merch-review-model.ts",
        "src/blocks/data/grid-advanced-merch-review-state.ts",
        "src/blocks/data/grid-advanced-merch-review.css",
        "src/blocks/data/grid-advanced-merch-activity-fixtures.ts",
      ];
    }
    if (block.category === "advanced") {
      const modules: Record<string, string> = {
        "data-grid-advanced-8": "grid-advanced-sheets",
        "data-grid-advanced-10": "grid-advanced-technician-capacity",
        "data-grid-advanced-11": "grid-advanced-factory-scorecard",
        "data-grid-advanced-12": "grid-advanced-freight",
        "data-grid-advanced-13": "grid-advanced-hr-scorecard",
        "data-grid-advanced-14": "grid-advanced-strategy-scorecard",
        "data-grid-advanced-15": "grid-advanced-retail-pnl-outlook",
        "data-grid-advanced-16": "grid-advanced-store-kpi-board",
        "data-grid-advanced-17": "grid-advanced-support-scorecard",
        "data-grid-advanced-22": "grid-advanced-job-schedule",
        "data-grid-advanced-23": "grid-advanced-prospect-database",
      };
      const module = modules[block.id];
      if (block.id === "data-grid-advanced-22") {
        return [
          ...paths(
            "data",
            module,
            `${module}-grid`,
            `${module}-forms`,
            `${module}-details`,
            `${module}-filters`,
          ),
          `src/blocks/data/${module}-model.ts`,
          ...paths("data", "grid-advanced"),
        ];
      }
      if (block.id === "data-grid-advanced-17") {
        return [
          ...paths("data", module, `${module}-panels`),
          `src/blocks/data/${module}-model.ts`,
          ...paths("data", "grid-advanced"),
        ];
      }
      if (block.id === "data-grid-advanced-15") {
        return [
          ...paths("data", module, `${module}-cells`, `${module}-panels`),
          `src/blocks/data/${module}-data.ts`,
          `src/blocks/data/${module}-model.ts`,
          `src/blocks/data/${module}.css`,
          ...paths("data", "grid-advanced"),
        ];
      }
      if (module) return paths("data", module, "grid-advanced");
    }
    if (block.category === "grouping" && block.index >= 5 && block.index < 7) {
      const module = ["grid-grouping-editorial", "grid-grouping-delivery"][block.index - 5];
      return paths("data", module, "grid-grouping");
    }
    if (block.category === "grouping" && block.index >= 3 && block.index < 5) {
      const module = ["grid-grouping-materials", "grid-grouping-reporting"][block.index - 3];
      return paths("data", module, "grid-grouping");
    }
    if (block.category === "grouping" && block.index < 3) {
      const module = ["grid-grouping-roadmap", "grid-grouping-revenue", "grid-grouping-cohorts"][
        block.index
      ];
      return paths("data", module, "grid-grouping");
    }
    if (
      ["data-grid-drag-drop-3", "data-grid-editing-2", "data-grid-expansion-2"].includes(block.id)
    ) {
      const module =
        block.id === "data-grid-drag-drop-3"
          ? "grid-dispatch"
          : block.id === "data-grid-editing-2"
            ? "grid-inventory"
            : "grid-treasury";
      return paths("data", module, "grid");
    }
    return paths("data", `grid-${block.category}`);
  }
  if (block.group === "chart") {
    if (block.id === "chart-55") {
      return [
        ...paths("data", "working-agreements", "working-agreements-matrix", "status-tracker"),
        "src/blocks/data/working-agreements-model.ts",
      ];
    }
    if (block.id === "chart-56") {
      return [
        ...paths("data", "revenue-map", "composed-charts"),
        "src/blocks/data/revenue-map-model.ts",
        "src/blocks/data/revenue-map-land.ts",
      ];
    }
    if (block.category === "status-tracker") {
      const module =
        variant === 38 ? "release-lanes" : variant === 39 ? "deploy-history" : "cron-run-history";
      return paths("data", module, "status-tracker");
    }
    if (block.id === "chart-16") return paths("data", "generation-mix");
    if (block.category === "bar-chart") {
      const module = [9, 10, 29, 30].includes(variant)
        ? "bar-comparisons"
        : [32, 33, 35, 40].includes(variant)
          ? "bar-operations"
          : "bar-slo-sync";
      return paths("data", module);
    }
    if (block.category === "composed-chart") {
      const module = [19, 21].includes(variant)
        ? "treasury-composed"
        : [20, 36].includes(variant)
          ? "sales-margin-composed"
          : "canary-composed";
      return paths("data", module, "charts");
    }
    if (block.category === "line-chart") {
      const module = [4, 26].includes(variant)
        ? "balance-floor-lines"
        : variant === 23
          ? "social-lines"
          : "commerce-lines";
      return paths("data", module, "charts");
    }
    if (block.category === "sparkline") {
      const module = [1, 2, 15, 25].includes(variant)
        ? "sparkline-business"
        : [3, 5, 11].includes(variant)
          ? "sparkline-finance"
          : [31, 41, 46].includes(variant)
            ? "sparkline-operations"
            : "sparkline-budgets";
      return paths("data", module, "charts");
    }
    const modules: Record<string, string> = {
      "area-chart": "area-panels",
      "pie-chart": "pie-charts",
      "radial-chart": "radial-charts",
      "slope-chart": "slope-charts",
      "sankey-chart": "sankey-charts",
    };
    return paths("data", modules[block.category] ?? "charts");
  }
  if (block.group === "ai-agents") {
    if (block.category === "ai-chat" && variant <= 3) {
      const module = ["ai-chat-copilot", "ai-chat-docked", "ai-chat-welcome"][variant - 1];
      return paths("data", module, "ai-chat-initial-variants");
    }
    if (block.category === "ai-chat" && variant >= 4 && variant <= 6) {
      const module = ["ai-chat-quote-sidebar", "ai-chat-connected-apps", "ai-chat-task-panel"][
        variant - 4
      ];
      return paths("data", module, "ai-chat-workspace-variants");
    }
    if (block.category === "ai-chat" && variant === 7) {
      return paths("data", "ai-chat-comparison");
    }
    if (block.category === "agent-activity") {
      const modules = [
        "agent-activity-approval",
        "agent-activity-feed",
        "agent-activity-research",
        "agent-activity-audit",
        "agent-activity-outcome",
      ];
      return paths("data", modules[variant - 1], "agent-activity-variants");
    }
    if (block.category === "ai-usage") {
      const modules = [
        "ai-usage-planner",
        "ai-usage-spend-map",
        "ai-usage-edge-nodes",
        "ai-usage-local-models",
      ];
      return paths("data", modules[variant - 1], "ai-usage-variants");
    }
    const chat = assistantModule(block);
    return chat ? paths("data", chat, "assistants") : [];
  }
  if (block.category === "digital-twin") return paths("data", "digital-twin");
  if (
    (block.category === "billing" && [2, 5, 8].includes(block.index)) ||
    (block.category === "users" && [3, 4].includes(block.index))
  )
    return paths("data", "queues");
  if (
    ["files", "bookings"].includes(block.category) ||
    (block.category === "travel" && block.index === 1)
  )
    return paths("data", "business");
  if (
    (block.category === "analytics" && block.index !== 8) ||
    (block.category === "dev-ops" && [0, 1, 2, 3, 4].includes(block.index)) ||
    (block.category === "agents" && [1, 2, 4, 6, 8].includes(block.index))
  )
    return paths("data", "operations");
  if (
    (block.category === "inventory" && [3, 6, 8, 9, 10].includes(block.index)) ||
    (block.category === "users" && block.index === 1) ||
    (block.category === "billing" && block.index === 3) ||
    (block.category === "crm" && [3, 8].includes(block.index))
  )
    return paths("data", "business");
  if (
    /Dashboard|Overview|Product Signals|Spend vs Budget|Travel Operator Home|Shop Activity|Agent Eval Report/.test(
      block.name,
    )
  )
    return paths("data", "operations");
  if (
    /Permission|Tool Access Matrix|CSV Import|Builder|Plan Change|Settings|Routing Policy|Connections|Feature Flags|SSO|Reorder Rules|Alert Rules|Prompt Editor|Timeline|Access Audit|Deal Board|Pipeline Workspace|Forecast Call|Plan Catalog|Tenant Billing/.test(
      block.name,
    )
  )
    return paths("data", "workflows");
  return paths("data", "grid");
}

export function templateImplementationTargets(template: {
  id: string;
  family: "business" | "workflow" | "collaboration";
}) {
  const sharedModules: Record<string, string> = {
    manifest: "commerce",
    surge: "commerce",
    limelight: "marketing",
    overture: "marketing",
    filespace: "drive",
    filebox: "drive",
  };
  const secondaryModules: Record<string, string[]> = {
    "golf-robot-fleet": [
      "golf-robot-fleet-operations",
      "golf-robot-fleet-operations-requests",
      "golf-robot-fleet-operations-robots",
      "golf-robot-fleet-operations-course",
      "golf-robot-fleet-club",
      "golf-robot-fleet-club-tee-sheet",
      "golf-robot-fleet-club-members",
      "golf-robot-fleet-club-shop",
      "golf-robot-fleet-admin",
      "golf-robot-fleet-admin-events",
      "golf-robot-fleet-event-details",
    ],
    "robot-fleet": [
      "robot-fleet-dashboard",
      "robot-fleet-missions",
      "robot-fleet-robots",
      "robot-fleet-map",
      "robot-fleet-maintenance",
      "robot-fleet-alerts",
      "robot-fleet-settings",
      "robot-fleet-assistant",
      "robot-fleet-shell",
    ],
    merchant: [
      "merchant-overview",
      "merchant-inventory",
      "merchant-buying",
      "merchant-buying-forms",
      "merchant-assortment",
      "merchant-promo",
      "merchant-settings",
      "merchant-navigation",
      "merchant-toolbar",
      "merchant-cycle-count",
      "merchant-forecast-review",
      "merchant-auth",
      "merchant-sales-margin",
      "merchant-stores",
    ],
    margin: ["margin-planning", "margin-ledger"],
    signal: [
      "signal-chart",
      "signal-goals",
      "signal-north-star",
      "signal-roadmap",
      "signal-accounts",
    ],
    strata: [
      "strata-overview",
      "strata-services",
      "strata-logs",
      "strata-monitors",
      "strata-monitor-details",
      "strata-releases",
      "strata-release-board",
      "strata-calendar",
      "strata-sources",
      "strata-settings",
      "strata-settings-general",
      "strata-settings-profile",
      "strata-settings-api",
      "strata-settings-security",
      "strata-settings-billing",
      "strata-shell",
      "strata-workspace-form",
      "strata-auth",
    ],
    surge: [
      "commerce-account-settings",
      "atlas-account-settings",
      "commerce-settings-general",
      "commerce-settings-domains",
      "commerce-settings-team",
      "commerce-settings-payments",
      "commerce-settings-notifications",
      "commerce-settings-billing",
      "commerce-settings-finance-dialogs",
      "commerce-settings-provider-dialog",
      "commerce-settings-records",
      "surge-shell-chrome",
      "surge-dashboard",
      "surge-date-range",
      "surge-operations",
      "surge-purchase-orders",
    ],
    manifest: [
      "commerce-account-settings",
      "atlas-account-settings",
      "commerce-settings-general",
      "commerce-settings-domains",
      "commerce-settings-team",
      "commerce-settings-payments",
      "commerce-settings-notifications",
      "commerce-settings-billing",
      "commerce-settings-finance-dialogs",
      "commerce-settings-provider-dialog",
      "commerce-settings-records",
      "manifest-auth",
      "manifest-dashboard",
      "manifest-inventory",
      "manifest-inventory-forms",
      "surge-operations",
    ],
    miro: [
      "miro-settings",
      "miro-settings-profile",
      "miro-settings-controls",
      "miro-notifications",
      "miro-calendar",
      "miro-workspace",
      "miro-detail",
      "miro-chair-board",
      "miro-shell-chrome",
      "miro-dashboard-charts",
    ],
    verve: [
      "verve-account-settings",
      "verve-settings-calendar-connection",
      "verve-settings-member-actions",
      "verve-settings-member-import",
      "verve-settings-plan-actions",
      "verve-key-dialog",
      "verve-settings-api-keys",
      "verve-settings-integrations",
      "verve-settings-navigation",
      "verve-settings-people-billing-surfaces",
      "verve-settings-people-billing",
      "verve-settings-webhooks",
      "verve-workspace-settings",
    ],
    atlas: ["atlas-account-settings", "atlas-shell-chrome", "atlas-timesheets"],
    filespace: [
      "drive-layout",
      "free/drive-button",
      "drive-settings",
      "drive-settings-profile",
      "drive-settings-workspace",
      "drive-settings-team",
      "drive-settings-member-detail",
      "drive-settings-billing",
      "drive-settings-components",
      "drive-settings-profile-menu",
      "drive-settings-free",
      "drive-settings-free/phone-input",
      "drive-pricing",
      "drive-workspace-menu",
      "drive-header-help",
      "drive-header-notifications",
    ],
    filebox: [
      "filebox-auth",
      "drive-layout",
      "free/drive-button",
      "drive-settings",
      "drive-settings-profile",
      "drive-settings-workspace",
      "drive-settings-team",
      "drive-settings-member-detail",
      "drive-settings-billing",
      "drive-settings-components",
      "drive-settings-profile-menu",
      "drive-settings-free",
      "drive-settings-free/phone-input",
      "drive-pricing",
      "drive-workspace-menu",
      "drive-header-help",
      "drive-header-notifications",
    ],
    mesh: ["mesh-canvas", "mesh-documents", "workflow-account-settings", "workflow-account-menu"],
    flux: [
      "flux-evaluations",
      "flux-memory",
      "flux-providers",
      "flux-routing",
      "flux-costs",
      "ai-operations",
      "flux-settings-workspace",
      "flux-settings-security",
      "flux-settings-api-keys",
      "flux-settings-webhooks",
      "flux-settings-header",
      "approvals",
      "flux-sidebar-quick-links",
      "flux-failures-workspace",
      "flux-failures",
      "flux-failure-detail",
      "flux-failure-form",
      "flux-failure-badge",
      "flux-queue-workspace",
      "flux-queue",
      "flux-queue-detail",
      "flux-queue-form",
      "flux-queue-fields",
      "flux-queue-badge",
      "free/flowly-progress",
      "workflow-account-settings",
      "workflow-account-menu",
    ],
    tempo: [
      "boards",
      "ai-operations",
      "workflow-account-settings",
      "workflow-account-menu",
      "tempo-chrome",
      "tempo-usage",
      "tempo-notifications",
      "free/flowly-progress",
    ],
    lucent: [
      "lucent-account",
      "lucent-account-menu",
      "lucent-account-sections",
      "lucent-clusters",
      "lucent-hosts",
      "lucent-registry",
      "lucent-general-settings",
      "lucent-notification-rules",
      "lucent-origins-dialog",
      "lucent-settings",
    ],
    pulse: [
      "pulse-knowledge",
      "pulse-reports",
      "pulse-settings",
      "settings-shared",
      "pulse-board",
      "pulse-ticket-create",
      "pulse-ticket-detail",
    ],
    cohort: [
      "cohort-people",
      "cohort-person-detail",
      "cohort-person-editor-fields",
      "cohort-settings",
      "cohort-time-off",
      "cohort-timesheets",
      "cohort-shell-chrome",
    ],
    roster: [
      "roster-calendar",
      "roster-approvals",
      "roster-import",
      "roster-directory",
      "roster-settings",
      "settings-shared",
      "roster-time-off",
      "roster-timesheets",
    ],
    echo: [
      "echo-sidebar",
      "echo-settings",
      "echo-chat-actions",
      "echo-composer",
      "echo-projects",
      "echo-scheduled",
      "echo-artifacts",
      "echo-resizable-layout",
      "echo-message-viewport",
    ],
    flowly: [
      "flowly-settings",
      "flowly-settings-fields",
      "flowly-settings-components",
      "flowly-settings-members",
      "flowly-settings-integrations",
      "flowly-settings-webhooks",
      "free/flowly-toggle-group",
      "free/flowly-radio-group",
      "free/flowly-progress",
    ],
  };
  const modules = [
    sharedModules[template.id] ?? template.id,
    ...(secondaryModules[template.id] ?? []),
    ...(["flowly", "flux", "lucent", "tempo", "mesh"].includes(template.id)
      ? ["workflow-shell"]
      : []),
  ];
  return [
    ...modules.map((module) => `src/templates/${template.family}/${module}.tsx`),
    ...(["filebox", "filespace"].includes(template.id)
      ? ["src/components/ui/drive-button.tsx"]
      : []),
    ...(template.id === "margin"
      ? [
          "src/templates/workflow/margin-model.ts",
          "src/templates/workflow/margin-currency.ts",
          "src/templates/workflow/margin.css",
        ]
      : []),
    ...(template.id === "signal"
      ? ["src/templates/workflow/signal-model.ts", "src/templates/workflow/signal.css"]
      : []),
    ...(template.id === "miro" ? ["src/templates/business/miro-open-time-model.ts"] : []),
    ...(template.id === "mesh" ? ["src/components/reui/progress-circle.tsx"] : []),
    ...(["flowly", "tempo", "flux", "cohort", "roster", "surge", "pulse"].includes(template.id)
      ? ["src/components/ui/template-progress.tsx"]
      : []),
    ...(template.family === "business" && ["surge", "manifest"].includes(template.id)
      ? ["src/components/ui/motion-policy.ts"]
      : []),
    ...(template.family === "collaboration" && ["pulse", "roster"].includes(template.id)
      ? ["src/templates/collaboration/settings-row.css"]
      : []),
    ...(template.id === "pulse"
      ? [
          "src/blocks/data/trend-foundation.tsx",
          "src/templates/collaboration/pulse-secondary.css",
          "src/templates/collaboration/pulse-ticket-model.ts",
          "src/templates/collaboration/pulse-knowledge-location.ts",
          "src/templates/collaboration/pulse-knowledge-data.ts",
          "src/templates/collaboration/pulse-ticket-data.ts",
          "src/templates/collaboration/pulse-ticket-detail.css",
          "src/templates/collaboration/pulse-ticket-overlay.css",
        ]
      : []),
    ...(template.id === "tempo"
      ? [
          "src/templates/workflow/tempo-board.css",
          "src/templates/workflow/tempo-notifications-data.ts",
          "src/templates/workflow/tempo-chrome.css",
          "src/templates/workflow/tempo-usage.css",
          "src/templates/workflow/tempo-notifications.css",
          "src/templates/workflow/tempo-context-panel.css",
          "src/blocks/application/navbar-variants/toolbars/notifications.tsx",
          "src/blocks/application/navbar-variants/toolbars/notification-feed-model.ts",
          "src/blocks/application/shells/calendar-panel.tsx",
          "src/blocks/data/data-utils.ts",
        ]
      : []),
    ...(template.id === "lucent"
      ? [
          "src/templates/workflow/lucent-account-model.ts",
          "src/templates/workflow/lucent-account-routes.ts",
          "src/templates/workflow/lucent-account.css",
        ]
      : []),
    ...(template.id === "flux"
      ? [
          "src/templates/workflow/flux-approvals.css",
          "src/templates/workflow/flux-failures.css",
          "src/templates/workflow/flux-queue.css",
          "src/templates/workflow/flux-queue-model.ts",
          "src/templates/workflow/flux-queue-state.ts",
          "src/templates/workflow/flux-runs-model.ts",
          "src/templates/workflow/flux-runs-state.ts",
          "src/templates/workflow/flux-runs-route.ts",
          "src/templates/workflow/flux-runs-route-model.ts",
          "src/templates/workflow/flux-sidebar-quick-links.css",
        ]
      : []),
  ];
}

export function implementationFirst(files: Record<string, string>, candidates: string[]) {
  const main = candidates.find((path) => files[path] !== undefined);
  if (!main) throw new Error(`Missing implementation source: ${candidates.join(", ")}`);
  // Keep the original source byte-for-byte: Copy, single-file download and ZIP
  // all refer to the same real module, including imports, data and local helpers.
  return { [main]: files[main], ...files };
}
