import assert from "node:assert/strict";
import { test } from "node:test";
import { bundleAssetFilter } from "../src/lib/bundle-assets.ts";
import { sourceImports } from "../src/lib/source-imports.ts";

test("block sources and ZIP media agree on aliases, relative imports and URL queries", () => {
  const paths = [
    ...sourceImports(
      "/src/blocks/commerce/cards/details.tsx",
      [
        'import "./details.css";',
        'import tile from "../../application/assets/card-brands/tile.svg?url";',
        'export { cover } from "@/blocks/commerce/card";',
        'void import(".././assets/image.jpg?raw");',
        'import { Check } from "lucide-react";',
      ].join("\n"),
    ),
  ];
  assert.deepEqual(paths, [
    "/src/blocks/commerce/cards/details.css",
    "/src/blocks/application/assets/card-brands/tile.svg",
    "/src/blocks/commerce/card",
    "/src/blocks/commerce/assets/image.jpg",
  ]);
});

test("commerce ZIPs include imported application images with notices but no unused siblings", () => {
  const files = {
    "src/blocks/commerce/shared.tsx": [
      'import icon from "../application/assets/card-extended/n8n.svg";',
      'import person from "@/blocks/application/shells/assets/portrait-0.jpg";',
      'import badge from "./../application/assets/card-brands/supabase.svg?url";',
    ].join("\n"),
    "src/blocks/reference.css": "",
  };
  const app = "/src/blocks/application/";
  for (const group of ["marketing", "ecommerce"]) {
    const include = bundleAssetFilter(group, files);
    for (const path of [
      "assets/README.md",
      "assets/card-extended/n8n.svg",
      "assets/card-brands/supabase.svg",
      "assets/card-extended/ATTRIBUTION.md",
      "assets/card-brands/LICENSE.txt",
      "shells/assets/portrait-0.jpg",
      "shells/assets/ATTRIBUTION.md",
    ])
      assert.ok(include(app + path), path);
    for (const path of [
      "assets/card-extended/unused.svg",
      "assets/card-brands/other.png",
      "assets/unrelated/README.md",
      "assets/card-extended-extra/ATTRIBUTION.md",
      "shells/assets/portrait-2.jpg",
    ])
      assert.equal(include(app + path), false, path);
    assert.ok(include("/src/blocks/commerce/assets/journal/ATTRIBUTION.md"));
    assert.ok(include("/src/blocks/assets/inter.woff2"));
  }
});

test("existing application and data exports preserve their asset boundaries", () => {
  const application = bundleAssetFilter("application", {});
  const data = bundleAssetFilter("solutions", {});
  for (const path of [
    "/src/blocks/application/assets/README.md",
    "/src/blocks/application/shells/assets/portrait-1.jpg",
  ]) {
    assert.ok(application(path));
    assert.equal(data(path), false);
  }
  for (const path of ["/src/blocks/commerce/assets/banner.svg", "/src/blocks/assets/font.woff2"]) {
    assert.equal(application(path), false);
    assert.equal(data(path), false);
  }
});
