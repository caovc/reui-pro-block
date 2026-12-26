export const guides = [
  {
    id: "workspace",
    group: "Suggested",
    title: "Workspace basics",
    summary: "Set up your team and decide who can invite people.",
    badge: "New",
    note: "Includes an invitation review.",
    steps: [
      "Choose a name the team will recognize and set a shared time zone.",
      "Give each member the lowest access level they need. Add a second administrator for recovery.",
      "Review the list of pending invitations before you share a workspace link.",
    ],
  },
  {
    id: "records",
    group: "Suggested",
    title: "Data model",
    summary: "Connect records, fields and saved views.",
    steps: [
      "Use one record for each customer or work item. Keep its identifier stable.",
      "Use a date field for a deadline and a person field for an owner. Both can be filtered later.",
      "Save a filtered view for the team. Hiding records in a view leaves the underlying data intact.",
    ],
  },
  {
    id: "access",
    group: "Suggested",
    title: "Permissions",
    summary: "Check who can read, change or share a project.",
    steps: [
      "Start at workspace access and review the roles assigned to each team.",
      "Check project-specific access for guests, including links shared outside the team.",
      "Remove expired invitations, then confirm the remaining members can still reach their projects.",
    ],
  },
  {
    id: "launch",
    group: "Getting started",
    title: "Launch checklist",
    summary: "Prepare your first workspace for the team.",
    badge: "6 steps",
    note: "Six checks before the first handoff.",
    steps: [
      "Choose a workspace name and region.",
      "Set the default role for new members.",
      "Create a project with an owner.",
      "Add a task and set a due date.",
      "Save a view for upcoming work.",
      "Review access before inviting the team.",
    ],
  },
  {
    id: "import",
    group: "Getting started",
    title: "Import data",
    summary: "Map contacts or tasks from a CSV file.",
    steps: [
      "Export a UTF-8 CSV with column names in the first row. Use a unique identifier to detect duplicates.",
      "Map each column to a matching field. Check dates and time zones on a small sample.",
      "Compare the expected row count with the preview and resolve rejected rows before importing.",
    ],
  },
  {
    id: "rules",
    group: "Getting started",
    title: "Automation guide",
    summary: "Choose a trigger and test the action on one record.",
    badge: "Updated",
    note: "Includes guidance for repeated events.",
    steps: [
      "Choose a specific event such as a task moving to Ready.",
      "Limit the rule to one project. Skip records that have already been processed.",
      "Test on a single example and review its history before applying the rule more broadly.",
    ],
  },
] as const;

export type Shortcut = { label: string; keys: string[][] };
export type Shortcuts = { group: string; commands: Shortcut[] };

export const shortcuts: Shortcuts[] = [
  {
    group: "Workspace",
    commands: [
      { label: "Open command menu", keys: [["Cmd", "K"]] },
      { label: "Capture a task", keys: [["C"]] },
      { label: "Switch workspace", keys: [["O"], ["W"]] },
      { label: "Toggle sidebar", keys: [["S"]] },
      { label: "Open account menu", keys: [["Shift", "P"]] },
    ],
  },
  {
    group: "Navigation",
    commands: [
      { label: "Go to overview", keys: [["G"], ["O"]] },
      { label: "Go to projects", keys: [["G"], ["P"]] },
      { label: "Go to calendar", keys: [["G"], ["C"]] },
      { label: "Open selection", keys: [["Enter"]] },
      { label: "Open in a new tab", keys: [["Ctrl", "Enter"]] },
    ],
  },
  {
    group: "Triage",
    commands: [
      { label: "Assign owner", keys: [["A"]] },
      { label: "Change priority", keys: [["P"]] },
      { label: "Set due date", keys: [["D"]] },
      { label: "Edit labels", keys: [["L"]] },
      { label: "Flag a blocker", keys: [["B"]] },
    ],
  },
  {
    group: "Board",
    commands: [
      { label: "Move to a column", keys: [["M"]] },
      { label: "Move card up", keys: [["Alt", "Up"]] },
      { label: "Move card down", keys: [["Alt", "Down"]] },
      { label: "Show task details", keys: [["I"]] },
      { label: "Archive card", keys: [["Shift", "A"]] },
    ],
  },
  {
    group: "Messages",
    commands: [
      { label: "Post an update", keys: [["Cmd", "Enter"]] },
      { label: "Reply to thread", keys: [["R"]] },
      { label: "Clear read messages", keys: [["Shift", "Backspace"]] },
      { label: "Shortcut reference", keys: [["?"]] },
    ],
  },
];

function normalize(text: string) {
  return text
    .toLowerCase()
    .replaceAll("⌘", "cmd ")
    .replaceAll("⌃", "ctrl ")
    .replaceAll("⌥", "alt ")
    .replaceAll("⇧", "shift ")
    .replaceAll("↵", "enter")
    .replace(/\bthen\b/g, " ")
    .replace(/[\s+]+/g, " ")
    .trim();
}

export function filterShortcuts(query: string) {
  const needle = normalize(query);
  return shortcuts
    .map(({ group, commands }) => ({
      group,
      commands: commands.filter(({ label, keys }) =>
        [group, label, keys.flat().join(" ")].some((part) => normalize(part).includes(needle)),
      ),
    }))
    .filter(({ commands }) => commands.length);
}

export function filterGuides(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return guides.filter((guide) => {
    const index = [guide.group, guide.title, guide.summary, ...guide.steps].join(" ").toLowerCase();
    return words.every((word) => index.includes(word));
  });
}
