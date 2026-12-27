export const models = [
  "Claude Sonnet 4.5",
  "Claude Opus 4.1",
  "GPT-5",
  "Gemini 2.5 Pro",
  "Llama 4",
];

export const exampleScript = "console.log('Hello, world!');";

// The demo only recognizes a console.log line containing one plain string.
// Treat the rest as text, including template expressions, escapes and calls.
export function scriptPreview(code: string, model: string) {
  if (!code.trim()) return { error: "Enter some code first.", field: "script" } as const;
  if (!models.includes(model))
    return { error: "Choose an AI model for the preview.", field: "model" } as const;
  const lines = code.trim().split(/\r?\n/);
  const messages: string[] = [];
  for (const text of lines) {
    const line = text.trim();
    if (!line || line.startsWith("//")) continue;
    const plain = /^console\.log\(\s*(?:"([^"\\]*)"|'([^'\\]*)')\s*\);?$/.exec(line);
    if (!plain) return { model, lines: lines.length, output: null };
    messages.push(plain[1] ?? plain[2]);
  }
  return { model, lines: lines.length, output: messages.length ? messages.join("\n") : null };
}
