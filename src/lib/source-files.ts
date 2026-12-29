import type { BlockMeta } from "@/data/types";
import { assistantModule } from "../blocks/data/assistants-entries.ts";
import { facetModule } from "../blocks/commerce/facets-entries.ts";
import { solutionModule } from "../blocks/data/solution-entries.ts";
import { marketingModule } from "../blocks/commerce/marketing-entries.ts";
import { sourceImports } from "./source-imports.ts";
import type { PreviewTheme } from "@/components/site/preview-theme";
import { blockImplementationCandidates, implementationFirst } from "./source-targets.ts";

export function blockFamily(block: BlockMeta) {
  return block.group === "application"
    ? "application"
    : ["marketing", "ecommerce"].includes(block.group)
      ? "commerce"
      : "data";
}

// A category router still runs the same preview and exposes every local variant.
// Keep unrelated editors, whiteboards and their font installer out of these ZIPs.
function applicationEntry(category: string) {
  switch (category) {
    case "form":
      return { module: "editors" };
    case "stats":
      return { module: "metrics" };
    case "list":
      return { module: "lists" };
    case "dashboard":
      return { module: "dashboards" };
    case "kanban-board":
    case "timeline":
    case "event-calendar":
      return { module: "planning" };
    case "schedule":
      return { module: "schedule" };
    case "wizard":
    case "onboarding":
      return { module: "form-flow", includeForms: true };
    case "sheet":
      return { module: "sheets", name: "SheetBlock", includeForms: true };
    case "settings":
    case "profile":
      return { module: "forms", name: "SettingsBlock" };
  }
}

type CategoryEntry = { module: string; name?: string; includeForms?: boolean };

function categoryEntry(block: BlockMeta): CategoryEntry | undefined {
  if (block.group === "application") return applicationEntry(block.category);
  if (assistantModule(block)) return { module: "assistants", name: "ChatBlock" };
  if (facetModule(block)) return { module: "facets" };
  if (solutionModule(block)) return { module: "solutions", name: "SolutionBlock" };
  if (marketingModule(block)) return { module: "marketing" };
}

export function assembleBlockFiles(
  block: BlockMeta,
  raw: Readonly<Record<string, string>>,
  customizationCss?: string,
  exportedTheme?: { theme: PreviewTheme; dark: boolean },
) {
  const family = blockFamily(block);
  const component = `${family === "application" ? "Application" : family === "commerce" ? "Commerce" : "Data"}Block`;
  const scope = categoryEntry(block);
  const module = scope ? family + "/" + scope.module : family;
  const binding = scope?.name ? "{ " + scope.name + " as " + component + " }" : component;
  const typography = scope ? "import '@/blocks/reference.css';\n" : "";
  const themeImports = exportedTheme
    ? `import { useLayoutEffect } from 'react';
import { setInheritedPreviewTheme, useGlobalTheme } from '@/components/site/global-theme-store';
import { applyTheme } from '@/components/site/preview-theme';
`
    : "";
  const themeSetup = exportedTheme
    ? `const exportedTheme = ${JSON.stringify(exportedTheme.theme, null, 2)} as const;
setInheritedPreviewTheme(exportedTheme, ${exportedTheme.dark});

`
    : "";
  const themeEffect = exportedTheme
    ? `  const { theme, dark } = useGlobalTheme();
  useLayoutEffect(() => applyTheme(theme, dark), [theme, dark]);
`
    : "";
  const entry = `${themeImports}${typography}import ${binding} from '@/blocks/${module}';

// Independent implementation. Local demo data; connect your own backend.
const block = ${JSON.stringify(block, null, 2)};

${themeSetup}export default function Example() {
${themeEffect}  return <${component} block={block} />;
}
`;
  const result: Record<string, string> = { [`${block.id}.tsx`]: entry };
  const seen = new Set<string>();
  function visit(path: string) {
    const resolved = [
      path,
      path + ".tsx",
      path + ".ts",
      path + "/index.tsx",
      path + "/index.ts",
    ].find((p) => raw[p] !== undefined);
    if (!resolved || seen.has(resolved)) return;
    seen.add(resolved);
    result[resolved.replace("/src/", "src/")] = raw[resolved];
    for (const imported of sourceImports(resolved, raw[resolved])) visit(imported);
  }
  visit(`/src/blocks/${module}`);
  if (scope) visit("/src/blocks/reference.css");
  // Sheet and setup downloads also expose the form shell and panel registry
  // used by the account examples, even when the selected flow renders alone.
  if (scope?.includeForms) visit("/src/blocks/application/forms.tsx");
  // Resolve the starter's providers through the selected foundation as well.
  visit("/src/components/ui/tooltip");
  visit("/src/components/ui/sonner");
  if (exportedTheme) {
    visit("/src/components/site/global-theme-store.ts");
    visit("/src/components/site/preview-theme.ts");
  }
  // Keep the shared body, focus and interaction rules too. Stopping at the
  // html rule omitted the preview's 14px baseline from standalone downloads.
  // Site-specific chrome begins at .brand, after these shared element rules.
  const sharedTheme = (raw["/src/index.css"] ?? "").split(/\n\.brand\s*\{/)[0];
  result["src/theme.css"] = customizationCss ? `${sharedTheme}\n${customizationCss}` : sharedTheme;
  result["src/styles/shadcn.css"] = raw["/src/styles/shadcn.css"] ?? "";
  return implementationFirst(result, blockImplementationCandidates(block));
}
