import { sourceImports } from "./source-imports.ts";

/** Keep the family's asset pack and include media imported by shared examples.
 * A marketing page can use a licensed icon or portrait from an application
 * block. Carry its license and parent README without adding every sibling.
 */
export function bundleAssetFilter(group: string, files: Record<string, string>) {
  const commerce = group === "marketing" || group === "ecommerce";
  const application = group === "application";
  const referenceFont = files["src/blocks/reference.css"] !== undefined;
  const reached = new Set<string>();
  const directories = new Set<string>();
  for (const [path, code] of Object.entries(files)) {
    if (!path.startsWith("src/") || !code.includes("assets/")) continue;
    for (const asset of sourceImports("/" + path, code)) {
      const boundary = asset.indexOf("/assets/");
      if (boundary < 0 || !asset.startsWith("/src/blocks/")) continue;
      reached.add(asset);
      let end = asset.lastIndexOf("/");
      while (end > boundary) {
        directories.add(asset.slice(0, end));
        end = asset.lastIndexOf("/", end - 1);
      }
    }
  }

  return (path: string) =>
    (commerce && path.startsWith("/src/blocks/commerce/")) ||
    (application && path.startsWith("/src/blocks/application/")) ||
    (referenceFont && path.startsWith("/src/blocks/assets/")) ||
    reached.has(path) ||
    (/\.(?:md|txt)$/.test(path) && directories.has(path.slice(0, path.lastIndexOf("/"))));
}
