import { zipSync, strToU8 } from "fflate";
import type { BlockMeta } from "@/data/types";
import { getCurrentPreviewTheme } from "@/components/site/global-theme-store";
import { excalidrawExportFiles } from "./excalidraw-export";
import { blockFiles, loadBlockSources } from "./source";
import { starterMain, starterViteConfig, starterHTML } from "./starter-files";
const assets = import.meta.glob("/src/blocks/**/assets/**/*.{jpg,jpeg,png,webp,svg,woff,woff2}", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;
const rawSvgAssets = import.meta.glob("/src/blocks/**/assets/**/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const packageManifest = import.meta.glob("/package.json", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
export async function downloadBundle(block: BlockMeta) {
  const theme = getCurrentPreviewTheme();
  const dark = document.documentElement.classList.contains("dark");
  const files = blockFiles(block, await loadBlockSources(block), theme, dark);
  const mode = theme.primitive === "base" ? " --mode base-ui" : "";
  const engineSetup = excalidrawExportFiles(files);
  const payload: Record<string, Uint8Array> = {};
  for (const [path, content] of Object.entries(files))
    payload[path === `${block.id}.tsx` ? "src/Example.tsx" : path] = strToU8(content);
  const commerce = ["marketing", "ecommerce"].includes(block.group);
  const application = block.group === "application";
  const referenceFont = files["src/blocks/reference.css"] !== undefined;
  await Promise.all(
    Object.entries(assets)
      .filter(
        ([path]) =>
          (commerce && path.includes("/commerce/")) ||
          (application && path.includes("/application/")) ||
          (referenceFont && path.startsWith("/src/blocks/assets/")),
      )
      .map(async ([path, url]) => {
        if (path.endsWith(".svg")) {
          const source = rawSvgAssets[path];
          if (source === undefined) throw new Error(`Could not include raw SVG ${path}`);
          payload[path.slice(1)] = strToU8(source);
          return;
        }
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Could not include asset ${path}`);
        payload[path.slice(1)] = new Uint8Array(await response.arrayBuffer());
      }),
  );
  for (const [path, content] of Object.entries(engineSetup)) payload[path] = strToU8(content);
  const original = JSON.parse(packageManifest["/package.json"]);
  payload["package.json"] = strToU8(
    JSON.stringify(
      {
        name: `${block.id}-example`,
        version: "1.0.0",
        private: true,
        type: "module",
        scripts: {
          dev: `vite${mode}`,
          build: `tsc --noEmit && vite build${mode}`,
          preview: `vite preview${mode}`,
          ...(engineSetup["scripts/copy-excalidraw-assets.mjs"]
            ? { postinstall: "node scripts/copy-excalidraw-assets.mjs" }
            : {}),
        },
        dependencies: original.dependencies,
        ...(original.overrides ? { overrides: original.overrides } : {}),
        devDependencies: {
          vite: original.devDependencies.vite,
          "@vitejs/plugin-react": original.devDependencies["@vitejs/plugin-react"],
          "@types/node": original.devDependencies["@types/node"],
          typescript: original.devDependencies.typescript,
          "@types/react": original.devDependencies["@types/react"],
          "@types/react-dom": original.devDependencies["@types/react-dom"],
        },
      },
      null,
      2,
    ),
  );
  payload["index.html"] = strToU8(starterHTML(theme, dark));
  payload["src/main.tsx"] = strToU8(starterMain);
  payload["vite.config.ts"] = strToU8(starterViteConfig);
  payload["tsconfig.json"] = strToU8(
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2023",
          types: ["vite/client", "node"],
          lib: ["ES2023", "DOM", "DOM.Iterable"],
          module: "ESNext",
          moduleResolution: "bundler",
          jsx: "react-jsx",
          allowSyntheticDefaultImports: true,
          esModuleInterop: true,
          strict: true,
          skipLibCheck: true,
          allowImportingTsExtensions: true,
          noEmit: true,
          paths: { "@/*": ["./src/*"] },
        },
        include: ["src"],
      },
      null,
      2,
    ),
  );
  payload["README.md"] = strToU8(
    `# ${block.name}\n\nIndependent composition using official free REUI and shadcn/ui components. Reference: ${block.reference}\n\nRequires Node.js 24+. Run npm install, then npm run dev. All demo actions are local. Replace the sample data and connect your own backend.\n\nThe entry is src/Example.tsx. Family modules are shared compositions; this bundle includes their transitive local dependencies.\n\nMIT open source code. Official REUI free portions Copyright (c) 2025 Keenthemes Inc; shadcn/ui portions Copyright (c) 2023 shadcn. Preserve repository and bundled component notices when redistributing. Image sources and rights are documented in the bundled asset attribution and license files.\n`,
  );
  // Preserve the MIT notice for the actual official REUI free implementations.
  const reuiNotices = import.meta.glob("/src/components/reui/*.{md,txt}", {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>;
  for (const [path, content] of Object.entries(reuiNotices))
    payload[path.slice(1)] = strToU8(content);
  const foundationNotices = import.meta.glob("/src/foundations/**/*.{md,txt}", {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>;
  for (const [path, content] of Object.entries(foundationNotices)) {
    if (theme.primitive === "base" || !path.startsWith("/src/foundations/base/")) {
      payload[path.slice(1)] = strToU8(content);
    }
  }
  const notices = import.meta.glob(["/LICENSE", "/THIRD_PARTY_NOTICES.md"], {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>;
  for (const [path, content] of Object.entries(notices)) payload[path.slice(1)] = strToU8(content);
  const imageNotes = import.meta.glob("/src/blocks/**/assets/**/*.{md,txt}", {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>;
  for (const [path, content] of Object.entries(imageNotes))
    if (
      (commerce && path.includes("/commerce/")) ||
      (application && path.includes("/application/")) ||
      (referenceFont && path.startsWith("/src/blocks/assets/"))
    )
      payload[path.slice(1)] = strToU8(content);
  const bytes = zipSync(payload);
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(bytes).buffer], { type: "application/zip" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${block.id}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
