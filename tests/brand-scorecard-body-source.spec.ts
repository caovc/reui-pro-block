import { expect, test } from "@playwright/test";
import {
  captureOriginalArchive,
  expectRawBytes,
  fileBytes,
  openSource,
  selectSource,
  sourceText,
  type SourceTarget,
} from "./fidelity-next-source.helpers";

const directory = "src/blocks/data";
const scorecard = `${directory}/grid-advanced-brand-scorecard`;
const body = `${scorecard}-body.ts`;
const activity = `${scorecard}-activity.ts`;
const observations = `${directory}/grid-advanced-merch-activity-fixtures.ts`;

for (const primitive of ["radix", "base"] as const) {
  test(`Brand Scorecard ${primitive} ships the same body and retail observations shown in source`, async ({
    page,
  }, info) => {
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
    });
    const target: SourceTarget = {
      id: "data-grid-advanced-25",
      name: "Brand Scorecard",
      kind: "block",
      route: `${primitive === "base" ? "./base/" : "./"}#/block/data-grid/advanced/data-grid-advanced-25?${preset}`,
      defaultPath: `${scorecard}.tsx`,
      selectedPath: body,
      requiredFiles: [
        body,
        activity,
        observations,
        `${scorecard}-format.ts`,
        `${scorecard}-tooltip.ts`,
      ],
    };
    const { dialog, choice } = await openSource(page, target, "archive");
    const { files } = await captureOriginalArchive(page, target, dialog, info);
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
    for (const path of target.requiredFiles) {
      expect(files[path], path).toBeDefined();
      expectRawBytes(files[path]!, await fileBytes(path), path);
    }
    const code = await selectSource(page, target, dialog, choice);
    await expect.poll(() => sourceText(code, target)).toBe((await fileBytes(body)).toString());
  });
}
