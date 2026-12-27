import {
  Blocks,
  CircleCheckBig,
  ClipboardCheck,
  CodeXml,
  FileCode2,
  LayoutPanelLeft,
  ListChecks,
  Search,
  SquareTerminal,
  type LucideIcon,
} from "lucide-react";

export type Capability = {
  icon: LucideIcon;
  name: string;
  compact: string;
  manual: string;
  shortManual: string;
  hint: string;
  example: string;
};

export const capabilities: Capability[] = [
  {
    icon: Search,
    name: "Search by Task",
    compact: "Search by Task",
    manual: "Compare every example by hand",
    shortManual: "Review each result by hand",
    hint: "Search by the job the interface needs to do.",
    example:
      "Try “assign a shift” to find a team calendar, even if you do not know the component name.",
  },
  {
    icon: ListChecks,
    name: "Ranked Results with Context",
    compact: "Context for Each Result",
    manual: "Pick a result without seeing its use",
    shortManual: "Choose with little context",
    hint: "See why each result fits the task.",
    example: "Compare a read-only agenda with an editable roster before choosing a calendar.",
  },
  {
    icon: LayoutPanelLeft,
    name: "Full Page Layout Planning",
    compact: "Plan the Whole Page",
    manual: "Sketch every section from scratch",
    shortManual: "Plan every page by hand",
    hint: "Try a layout that already combines related controls.",
    example: "A billing page can include a date filter, an invoice table and a download action.",
  },
  {
    icon: CodeXml,
    name: "Component API Reference",
    compact: "Check the Actual API",
    manual: "Guess the prop names and states",
    shortManual: "Guess props and states",
    hint: "Check the component signature in the source.",
    example: "Look up the switch change handler before wiring it to your preferences.",
  },
  {
    icon: FileCode2,
    name: "Working UI Examples",
    compact: "Try Live Examples",
    manual: "Write a test page for each idea",
    shortManual: "Build an example yourself",
    hint: "Try interactions with sample data before writing code.",
    example: "Open a dialog with Enter, dismiss it with Escape and check where focus lands.",
  },
  {
    icon: SquareTerminal,
    name: "Package Install Steps",
    compact: "See Install Steps",
    manual: "Look up each package and command",
    shortManual: "Find every dependency",
    hint: "Check the packages and scripts included in the project.",
    example: "Review the downloaded package file before installing anything on your machine.",
  },
  {
    icon: CircleCheckBig,
    name: "Props and Usage Checks",
    compact: "Validate Component Usage",
    manual: "Find invalid options after integration",
    shortManual: "Find errors after coding",
    hint: "Compare your props with the values the component accepts.",
    example: "A type check can catch a misspelled button variant before the preview opens.",
  },
  {
    icon: Blocks,
    name: "Reusable Blocks",
    compact: "Reuse a Block",
    manual: "Build the same layout more than once",
    shortManual: "Repeat common layouts",
    hint: "Adapt an existing group of controls to a second use.",
    example: "Use the same search and filter controls for an order list and an invoice list.",
  },
  {
    icon: ClipboardCheck,
    name: "Final UI Review",
    compact: "Review the Result",
    manual: "Write a separate checklist for each page",
    shortManual: "Review pages one by one",
    hint: "Recheck the final screen with actual content.",
    example:
      "Verify that a long item name wraps at phone width and that its actions stay reachable.",
  },
];
