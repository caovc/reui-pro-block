export const promptOwners = {
  "Nora Quinn": "AI product lead",
  "Jai Santos": "Prompt curator",
  "Robin Ash": "Safety analyst",
  "Ellis Wood": "ML engineer",
} as const;

export const promptTabs = ["Overview", "My queue", "Review", "Stale", "Activity"] as const;
export type PromptTab = (typeof promptTabs)[number];
export type PromptState = "Review required" | "Stale" | "Ready" | "Live" | "Draft";
export type Prompt = {
  id: string;
  name: string;
  owner: keyof typeof promptOwners;
  provider: string;
  checkId: string;
  risk: "Critical" | "High" | "Medium" | "Low";
  status: PromptState;
  check: "Safety" | "Owner" | "Evaluation" | "Routing";
  updated: number;
  due: number;
  history: string[];
};

type PromptSeed = [
  string,
  Prompt["owner"],
  Prompt["risk"],
  PromptState,
  Prompt["check"],
  number,
  number,
  number,
];

const queue: PromptSeed[] = [
  ["Retention Health Brief", "Nora Quinn", "Critical", "Review required", "Safety", 11, 12, 2],
  ["Help Desk Assistant", "Jai Santos", "High", "Stale", "Safety", 11, 12, 1],
  ["Tool Selection Rules", "Robin Ash", "Critical", "Review required", "Safety", 12, 12, 4],
  ["Return Window Guidance", "Nora Quinn", "Critical", "Stale", "Owner", 10, 12, 5],
  ["Payment Outlier Notes", "Ellis Wood", "Medium", "Draft", "Evaluation", 10, 13, 3],
  ["Access Policy Walkthrough", "Nora Quinn", "High", "Review required", "Owner", 12, 13, 5],
  ["Sensitive Record Guard", "Robin Ash", "Critical", "Review required", "Safety", 12, 13, 4],
  ["Escalation Detector", "Robin Ash", "Medium", "Live", "Safety", 10, 14, 4],
  ["Backup Route Selector", "Ellis Wood", "Low", "Ready", "Routing", 12, 15, 2],
  ["Plan Cap Guidance", "Nora Quinn", "Low", "Live", "Evaluation", 9, 16, 1],
  ["Account Digest", "Jai Santos", "Low", "Ready", "Routing", 12, 17, 5],
  ["Support Issue Labeler", "Ellis Wood", "High", "Draft", "Evaluation", 9, 17, 1],
  ["Shipping Delay Advisory", "Jai Santos", "Medium", "Review required", "Owner", 11, 18, 4],
  ["Import Safety Review", "Robin Ash", "High", "Stale", "Safety", 8, 18, 3],
];

export function initialPrompts(): Prompt[] {
  return queue.map(([name, owner, risk, status, check, updated, due, pool], index) => ({
    id: "PRM-" + (6210 + index),
    name,
    owner,
    risk,
    status,
    check,
    updated,
    due,
    provider: "PROV-" + (3310 + pool),
    checkId: "SAFE-" + (1730 + index),
    history: [],
  }));
}

export function promptInTab(prompt: Prompt, tab: PromptTab) {
  switch (tab) {
    case "My queue":
      return prompt.owner === "Nora Quinn";
    case "Review":
      return prompt.status === "Review required";
    case "Stale":
      return prompt.status === "Stale";
    case "Activity":
      return prompt.updated === 12 || prompt.history.length > 0;
    case "Overview":
      return true;
  }
}

export function reviewPrompt(items: Prompt[], id: string, status: "Ready" | "Stale") {
  return items.map((item) => {
    if (item.id !== id || item.status === status) return item;
    return {
      ...item,
      status,
      updated: 12,
      history: [...item.history, item.status + " → " + status],
    };
  });
}

export function promptExport(item: Prompt) {
  return {
    Prompt: item.name,
    ID: item.id,
    Owner: item.owner,
    Risk: item.risk,
    Status: item.status,
    Check: item.check,
    Provider: item.provider,
    Evidence: item.checkId,
    Due: "Jun " + item.due + ", 2026",
  };
}

export function stagePercent(status: PromptState) {
  return { "Review required": 42, Stale: 34, Ready: 82, Live: 100, Draft: 20 }[status];
}
