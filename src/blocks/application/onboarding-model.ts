export type SetupValues = {
  name: string;
  avatar: string;
  jobTitle: string;
  timezone: string;
  updates: boolean;
  role: string;
  source: string;
  workspace: string;
  workspaceUrl: string;
  teamSize: string;
  goals: string[];
  invites: string[];
  inviteRoles: string[];
  summary: boolean;
  agent: string;
};

export function initialSetup(variant = 1): SetupValues {
  return {
    name: "Jordan Ellis",
    avatar: "",
    jobTitle: variant === 2 || variant === 3 ? "Product Lead" : "Product Engineer",
    timezone: "",
    updates: true,
    role: "Developer",
    source: "",
    workspace: "Birch Studio",
    workspaceUrl: "birch",
    teamSize: "11-50",
    goals: ["Product roadmaps", "Engineering sprints"],
    invites: ["julian@example.com", "ava@example.com"],
    inviteRoles: ["Admin", "Member"],
    summary: true,
    agent: variant === 6 || variant === 8 ? "codex" : "",
  };
}

const stages = [
  {
    id: "profile",
    label: "Profile",
    title: "Set up your profile",
    description: "Add the details your teammates will see in the workspace.",
    optional: false,
  },
  {
    id: "role",
    label: "Role",
    title: "Choose your role",
    description: "We’ll use your role to tailor the suggested tools.",
    optional: false,
  },
  {
    id: "source",
    label: "Source",
    title: "How did you hear about us?",
    description: "Let us know what brought you to Bricklane.",
    optional: true,
  },
  {
    id: "workspace",
    label: "Workspace",
    title: "Create your workspace",
    description: "Give your team a place to work together.",
    optional: false,
  },
  {
    id: "goals",
    label: "Goals",
    title: "Choose your first goals",
    description: "Choose at least one workflow to get started.",
    optional: false,
  },
  {
    id: "invites",
    label: "Invite",
    title: "Invite teammates",
    description: "Add the people you’d like to work with.",
    optional: true,
  },
  {
    id: "agent",
    label: "Agent",
    title: "Choose your agent",
    description: "Choose the assistant you want to connect.",
    optional: false,
  },
  {
    id: "api",
    label: "API access",
    title: "Set up API access",
    description: "Review the local setup instructions for your assistant.",
    optional: false,
  },
] as const;
export type StageId = (typeof stages)[number]["id"];
export type SetupStep = {
  id: StageId;
  label: string;
  title: string;
  description: string;
  optional: boolean;
};

export function setupSteps(variant: number): SetupStep[] {
  const agent = variant === 6 || variant === 8;
  return stages.slice(0, agent ? 8 : 6).map((step) => ({
    ...step,
    title:
      agent || variant === 9
        ? step.title.replace(/\b\w/g, (letter) => letter.toUpperCase())
        : step.title,
  }));
}

export type SetupIssue = { field: keyof SetupValues; message: string; index?: number };

export function checkSetup(id: StageId, values: SetupValues): SetupIssue | undefined {
  switch (id) {
    case "profile":
      if (!values.name.trim()) return { field: "name", message: "Enter your full name." };
      break;
    case "role":
      if (!values.role) return { field: "role", message: "Choose your role." };
      break;
    case "workspace":
      if (!values.workspace.trim())
        return { field: "workspace", message: "Enter a workspace name." };
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.workspaceUrl.trim()))
        return {
          field: "workspaceUrl",
          message: "Use lowercase letters, numbers and single hyphens.",
        };
      if (!values.teamSize) return { field: "teamSize", message: "Choose your team size." };
      break;
    case "goals":
      if (!values.goals.length) return { field: "goals", message: "Choose at least one goal." };
      break;
    case "invites": {
      const seen = new Set<string>();
      for (const [index, value] of values.invites.entries()) {
        const email = value.trim().toLowerCase();
        if (!email) continue;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          return { field: "invites", message: "Enter a valid email address.", index };
        if (seen.has(email))
          return { field: "invites", message: "This email is already listed.", index };
        seen.add(email);
      }
      break;
    }
    case "agent":
      if (!values.agent.trim()) return { field: "agent", message: "Choose an agent." };
      break;
  }
}

export type SetupState = { values: SetupValues; step: number; done: boolean; attempted: boolean };
export function startSetup(variant = 1): SetupState {
  return { values: initialSetup(variant), step: 1, done: false, attempted: false };
}

export function canVisit(variant: number, current: number, target: number, done = false) {
  return (
    Number.isInteger(target) &&
    target >= 1 &&
    target <= (variant === 6 || variant === 8 ? 8 : 6) &&
    (variant === 5 || done || target <= current)
  );
}

export function hasSkip(variant: number, step: number) {
  return variant !== 5 && step > 1 && (step < 6 || variant === 6 || variant === 8);
}

export function advanceSetup(variant: number, state: SetupState, skip = false): SetupState {
  const { step, values, done } = state;
  if (done) return state;
  const steps = setupSteps(variant);
  const current = steps[step - 1];
  if (skip && !hasSkip(variant, step)) return state;
  const next =
    skip && current.optional
      ? {
          ...values,
          ...(current.id === "source"
            ? { source: "" }
            : { invites: [""], inviteRoles: ["Member"] }),
        }
      : values;
  // Dots allow a visitor to inspect any page. Completion must still check all
  // required answers and return to the first error regardless of the route.
  const last = step === steps.length;
  const invalid = last
    ? steps.findIndex((item) => checkSetup(item.id, next))
    : checkSetup(current.id, next)
      ? step - 1
      : -1;
  if (invalid >= 0) return { values: next, step: invalid + 1, done: false, attempted: true };
  return { values: next, step: last ? step : step + 1, done: last, attempted: false };
}
