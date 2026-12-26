export const assistants = [
  { id: "claude", name: "Claude Code", context: "coding sessions" },
  { id: "opencode", name: "OpenCode", context: "terminal projects" },
  { id: "openclaw", name: "OpenClaw", context: "workspace tasks" },
  { id: "gemini", name: "Gemini", context: "research notes" },
  { id: "cursor", name: "Cursor", context: "editor sessions" },
  { id: "codex", name: "OpenAI Codex", context: "Codex CLI sessions" },
] as const;

export type Assistant = (typeof assistants)[number];

// Only fixed demo slugs reach the clipboard. The examples are shell comments
// so pasting them cannot install a package or alter the user's environment.
export function previewFor(selection: string) {
  const assistant = assistants.find(({ id }) => id === selection) ?? assistants[5];
  const key = "demo-" + assistant.id;
  return {
    ...assistant,
    key,
    setup: [
      {
        label: "Get Your API Key",
        hint: "Explore the sample key. Real credentials are never needed.",
        example: "",
      },
      {
        label: "Set Your API Key as an Environment Variable",
        hint: "Preview a local environment setting for " + assistant.name + ".",
        example: "# BRICKLANE_KEY=" + key,
      },
      {
        label: "Install the Plugin",
        hint: "This example is a comment. Nothing is installed or connected.",
        example: "# bricklane demo install " + assistant.id,
      },
    ],
  };
}

export type AgentPreview = ReturnType<typeof previewFor>;

export type AgentChecklist = {
  open: number | null;
  checked: boolean[];
};

export function sampleChecklist(): AgentChecklist {
  return { open: 2, checked: [true, true, false] };
}

export type Checklists = Partial<Record<Assistant["id"], AgentChecklist>>;

export function updateChecklist(
  records: Checklists,
  id: Assistant["id"],
  change: { open: number | null } | { item: number; checked: boolean },
): Checklists {
  const current = records[id] ?? sampleChecklist();
  const next =
    "open" in change
      ? { ...current, open: change.open }
      : {
          ...current,
          checked: current.checked.map((value, index) =>
            index === change.item ? change.checked : value,
          ),
        };
  return { ...records, [id]: next };
}
