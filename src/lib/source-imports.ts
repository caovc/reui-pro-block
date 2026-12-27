// Resolve local specifiers the same way for the source tree and the project ZIP.
// Paths have a leading slash, matching Vite's import.meta.glob keys.
export function* sourceImports(path: string, source: string) {
  for (const match of source.matchAll(/(?:from\s*|import\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)) {
    const imported = match[1].split("?")[0];
    if (imported.startsWith("@/")) {
      yield "/src/" + imported.slice(2);
    } else if (imported.startsWith(".")) {
      const parts = path.slice(0, path.lastIndexOf("/")).split("/");
      for (const part of imported.split("/")) {
        if (part === "..") parts.pop();
        else if (part !== ".") parts.push(part);
      }
      yield parts.join("/");
    }
  }
}
