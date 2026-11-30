export type FlowPrimitive = "radix" | "base";

/** Exercise the real production foundation entry, including under a site subpath. */
export function flowPreviewUrl(baseURL: string | undefined, primitive: FlowPrimitive, id: string) {
  if (!baseURL) throw new Error("A Flow preview baseURL is required");
  const root = new URL("./", baseURL);
  if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
  return (
    new URL(primitive === "base" ? "base/" : "./", root).toString() +
    `#/preview/application/flow/${id}`
  );
}
