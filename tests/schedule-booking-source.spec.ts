import { expect, test } from "@playwright/test";
import {
  fileBytes,
  openSource,
  selectSource,
  sourceText,
  type SourceTarget,
} from "./fidelity-next-source.helpers";

const implementation = "src/blocks/application/schedule-booking.tsx";
const stylesheet = "src/blocks/application/schedule-booking.css";

for (const primitive of ["radix", "base"] as const) {
  for (const variant of [2, 3, 9]) {
    test(`Schedule ${variant} ${primitive} opens on booking code and exposes its stylesheet`, async ({
      page,
    }) => {
      const id = `schedule-${variant}`;
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style: "sera", mode: "light" }),
      });
      const target: SourceTarget = {
        id,
        kind: "block",
        name: id,
        route: `${primitive === "base" ? "./base/" : "./"}#/block/application/schedule/${id}?${preset}`,
        defaultPath: implementation,
        selectedPath: stylesheet,
        requiredFiles: [implementation, stylesheet],
      };
      const { dialog, choice } = await openSource(page, target);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      const code = await selectSource(page, target, dialog, choice);
      await expect
        .poll(() => sourceText(code, target))
        .toBe((await fileBytes(stylesheet)).toString());
    });
  }
}
