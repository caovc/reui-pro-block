import { workspaceOrigin } from "../../templates/workflow/lucent-preferences-data.ts";

// A list of origins, one per line or comma-separated. Rows are all validated
// before the caller changes the draft. Files are read entirely in the browser.
export function readOriginList(text: string) {
  const origins = new Set<string>();
  const lines = text.split(/\r\n?|\n/);
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    for (const column of line.split(",")) {
      const item = column.trim();
      const value = item.startsWith('"') && item.endsWith('"') ? item.slice(1, -1) : item;
      const origin = workspaceOrigin(value);
      if (!origin)
        throw new Error(
          "Invalid origin on line " + (index + 1) + ". Use HTTP or HTTPS without a path.",
        );
      origins.add(origin);
    }
  }
  if (!origins.size) throw new Error("No origins found in this file.");
  return [...origins];
}
