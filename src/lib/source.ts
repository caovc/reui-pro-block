import type { BlockMeta } from "@/data/types";
import { getCurrentPreviewTheme } from "@/components/site/global-theme-store";
import { defaultTheme, themeCSS, type PreviewTheme } from "@/components/site/preview-theme";
import { assembleBlockFiles } from "./source-files";
import type { UiFoundation } from "./ui-foundation";
import { getFoundationComponentsConfig, selectFoundationSources } from "./ui-foundation-source";
const raw = import.meta.glob(
  [
    "/src/blocks/**/*.{ts,tsx,css}",
    "/src/components/ui/**/*.{ts,tsx,css}",
    "/src/foundations/base/ui/**/*.{ts,tsx,css}",
    "/src/foundations/styles/**/*.{ts,tsx,css}",
    "/src/components/brand-mark.tsx",
    "/src/components/site/{global-theme-store,preview-theme}.ts",
    "/src/components/icons/*.{ts,tsx}",
    "/src/components/reui/**/*.{ts,tsx,css}",
    "/src/templates/workflow/free/flowly-toggle-group.tsx",
    "/src/templates/workflow/tempo-notifications-data.ts",
    "/src/templates/workflow/tempo-notifications.css",
    "/src/templates/workflow/strata-{cron,domain,jobs-model,releases-model,services-model,slo-engine,source-providers,sources-model}.ts",
    "/src/templates/collaboration/drive-settings-free.tsx",
    "/src/templates/collaboration/drive-settings-{data,options}.ts",
    "/src/templates/collaboration/drive-settings-free/phone-input.tsx",
    "/src/templates/collaboration/assets/drive-phone-LICENSES.txt",
    "/src/hooks/*.{ts,tsx}",
    "/src/lib/{utils,download,demo-artwork,maplibre-runtime,ui-foundation}.ts",
    "/src/data/types.ts",
    "/src/index.css",
    "/src/styles/shadcn.css",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;
export function blockFiles(
  block: BlockMeta,
  selection: UiFoundation | PreviewTheme = getCurrentPreviewTheme(),
  resolvedDark?: boolean,
) {
  const theme = { ...defaultTheme, ...selection };
  const dark =
    resolvedDark ??
    (typeof document === "undefined"
      ? theme.mode === "dark"
      : document.documentElement.classList.contains("dark"));
  const files = assembleBlockFiles(block, selectFoundationSources(raw, theme), themeCSS(theme), {
    theme,
    dark,
  });
  if (files["src/templates/collaboration/drive-settings-free/phone-input.tsx"] !== undefined) {
    const notice = "src/templates/collaboration/assets/drive-phone-LICENSES.txt";
    files[notice] = raw[`/${notice}`];
  }
  files["components.json"] = JSON.stringify(getFoundationComponentsConfig(theme), null, 2) + "\n";
  return files;
}
export { downloadFile } from "./download";
