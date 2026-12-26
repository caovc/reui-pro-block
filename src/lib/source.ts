import type { BlockMeta } from "@/data/types";
import { getCurrentPreviewTheme } from "@/components/site/global-theme-store";
import { defaultTheme, themeCSS, type PreviewTheme } from "@/components/site/preview-theme";
import { assembleBlockFiles, blockFamily } from "./source-files";
import type { UiFoundation } from "./ui-foundation";
import { getFoundationComponentsConfig, selectFoundationSources } from "./ui-foundation-source";

type Sources = Record<string, string>;
const loaders = {
  application: () => import("./block-sources/application"),
  data: () => import("./block-sources/data"),
  commerce: () => import("./block-sources/commerce"),
};
const requests: Partial<Record<keyof typeof loaders, Promise<Sources>>> = {};

// React's use() needs stable promises. Keep only family source text here,
// never a selected theme or a generated starter for a particular block.
export function loadBlockSources(block: BlockMeta) {
  const family = blockFamily(block);
  return (requests[family] ??= loaders[family]().then(({ default: raw }) => raw));
}

export function blockFiles(
  block: BlockMeta,
  raw: Sources,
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
