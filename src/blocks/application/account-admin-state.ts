import { createContext, useContext } from "react";
import { Settings, User, Users, Shield, Bell, Puzzle } from "lucide-react";

export const sections = [
  { name: "General", icon: Settings },
  { name: "Profile", icon: User },
  { name: "Members", icon: Users },
  { name: "Permissions", icon: Shield },
  { name: "Notifications", icon: Bell },
  { name: "Integrations", icon: Puzzle },
] as const;
export type SectionName = (typeof sections)[number]["name"];
export type Role = "Owner" | "Admin" | "Editor" | "Viewer";
export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  job: string;
  team: string;
  status: string;
  activity: string;
};

export const initialMembers: Member[] = [
  {
    id: "mara",
    name: "Mara Ellis",
    email: "mara@bricklane.example",
    role: "Owner",
    job: "Operations director",
    team: "Operations",
    status: "Active",
    activity: "Active now",
  },
  {
    id: "ivy",
    name: "Ivy Chen",
    email: "ivy@bricklane.example",
    role: "Editor",
    job: "Revenue manager",
    team: "Revenue",
    status: "Invited",
    activity: "Invited 2 days ago",
  },
  {
    id: "owen",
    name: "Owen Reed",
    email: "owen@bricklane.example",
    role: "Admin",
    job: "Platform lead",
    team: "Engineering",
    status: "Active",
    activity: "12 min ago",
  },
  {
    id: "rosa",
    name: "Rosa Bell",
    email: "rosa@bricklane.example",
    role: "Editor",
    job: "Support manager",
    team: "Support",
    status: "Needs review",
    activity: "Today",
  },
  {
    id: "theo",
    name: "Theo West",
    email: "theo@bricklane.example",
    role: "Viewer",
    job: "Design lead",
    team: "Design",
    status: "Active",
    activity: "Yesterday",
  },
];
export const [owner] = initialMembers;
export const controls = ["Owner", "Admin", "Editor"] as const;
export const zones = [
  "(GMT+1) Berlin",
  "(GMT) London",
  "(GMT-5) New York",
  "(GMT+8) Singapore",
  "(GMT+9) Tokyo",
];
export const storageKey = "bricklane:account-admin:v1";
export type PageValues = {
  text: Record<string, string>;
  checks: Record<string, boolean>;
  lists: Record<string, string[]>;
  roster?: Member[];
};
type Workspace = Record<SectionName, PageValues>;
const emptyPage = (): PageValues => ({ text: {}, checks: {}, lists: {} });

function isMap(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function isPage(value: unknown): value is PageValues {
  return (
    isMap(value) &&
    isMap(value.text) &&
    Object.values(value.text).every((item) => typeof item === "string") &&
    isMap(value.checks) &&
    Object.values(value.checks).every((item) => typeof item === "boolean") &&
    isMap(value.lists) &&
    Object.values(value.lists).every(
      (items) => Array.isArray(items) && items.every((item) => typeof item === "string"),
    ) &&
    (value.roster === undefined ||
      (Array.isArray(value.roster) &&
        value.roster.every(
          (member) =>
            isMap(member) &&
            Object.keys(owner).every((key) => typeof member[key] === "string") &&
            ["Owner", "Admin", "Editor", "Viewer"].includes(String(member.role)),
        )))
  );
}
export function readWorkspace(): Workspace {
  const workspace: Workspace = {
    General: emptyPage(),
    Profile: emptyPage(),
    Members: emptyPage(),
    Permissions: emptyPage(),
    Notifications: emptyPage(),
    Integrations: emptyPage(),
  };
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (isMap(stored))
      for (const { name } of sections) {
        const page = stored[name];
        if (isPage(page)) workspace[name] = page;
      }
  } catch {
    /* A preview with storage disabled still keeps its settings while open. */
  }
  return workspace;
}

type EditPage = (update: (page: PageValues) => PageValues) => void;
export const PageContext = createContext<{ page: PageValues; update: EditPage } | null>(null);
export function useFields() {
  const { page, update } = useContext(PageContext)!;
  return {
    page,
    update,
    setText: (key: string, value: string) =>
      update((state) => ({ ...state, text: { ...state.text, [key]: value } })),
    setCheck: (key: string, value: boolean) =>
      update((state) => ({ ...state, checks: { ...state.checks, [key]: value } })),
    setList: (key: string, value: string[]) =>
      update((state) => ({ ...state, lists: { ...state.lists, [key]: value } })),
  };
}
