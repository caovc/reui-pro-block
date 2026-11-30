import { expect, test } from "@playwright/test";
import {
  captureOriginalArchive,
  fileBytes,
  openSource,
  selectSource,
  sourceText,
  verifyOriginalClosure,
  type SourceTarget,
} from "./fidelity-next-source.helpers";

const modulePath = "src/blocks/data/grid-advanced-fourplex";
for (const library of ["radix", "base"] as const) {
  const entry = library === "base" ? "./base/" : "./";
  const target: SourceTarget = {
    kind: "block",
    id: "data-grid-advanced-7",
    name: "Fourplex Pro Forma",
    route: entry + "#/block/data-grid/advanced/data-grid-advanced-7",
    defaultPath: modulePath + ".tsx",
    selectedPath: modulePath + "-model.ts",
    requiredFiles: [
      modulePath + ".tsx",
      modulePath + "-model.ts",
      modulePath + ".css",
      "src/blocks/data/grid-advanced-model-grid.tsx",
      "src/blocks/data/grid-advanced-finance-controls.tsx",
      "src/components/reui/data-grid/data-grid-table.tsx",
    ],
  };

  test(library + " Fourplex exposes and copies the financial model", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const { dialog, choice } = await openSource(page, target);
    const viewer = await selectSource(page, target, dialog, choice);
    const expected = (await fileBytes(target.selectedPath)).toString("utf8");
    await expect.poll(() => sourceText(viewer, target)).toBe(expected);
    await viewer.getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
  });

  test(
    library + " Fourplex exports its native grid and financial model",
    async ({ page }, info) => {
      const { dialog } = await openSource(page, target, "archive");
      const { files } = await captureOriginalArchive(page, target, dialog, info);
      await verifyOriginalClosure(target, files, info, library);
    },
  );
}
