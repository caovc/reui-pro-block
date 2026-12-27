import { checkAddresses, type Person } from "./members-people-model.ts";

export const contactOwners = [
  "Mira Soto",
  "Alex Jones",
  "Leo Garner",
  "Noah Vale",
  "Sana Quinn",
  "Sara Choi",
];
export const stages = ["Lead", "MQL", "SQL", "Opportunity", "Customer"] as const;
export type Stage = (typeof stages)[number];
export type Activity = "Call" | "Meeting" | "Email" | "Automation" | "Note" | "Added";
export type Contact = Person & {
  account: string;
  owner: string;
  stage: Stage;
  activity: Activity;
  when: string;
  deals: number[];
  lists: string[];
  emails: { subject: string; note: string }[];
};

function seed(
  name: string,
  account: string,
  domain: string,
  owner: string,
  stage: Stage,
  activity: Activity,
  when: string,
  ...deals: number[]
): Contact {
  const id = name.toLowerCase().replace(" ", ".");
  return {
    id,
    name,
    account,
    email: id + "@" + domain + ".example",
    owner,
    stage,
    activity,
    when,
    deals,
    lists: [],
    emails: [],
  };
}

export const contacts: Contact[] = [
  seed(
    "Amina Bell",
    "Alpine Freight",
    "alpine",
    contactOwners[4],
    "Customer",
    "Call",
    "4 hours ago",
    38000,
  ),
  seed(
    "Beau Trent",
    "Ridge Energy",
    "ridge",
    contactOwners[5],
    "Opportunity",
    "Meeting",
    "Yesterday",
    67000,
  ),
  seed("Clara Flores", "Copper Devices", "copper", contactOwners[1], "MQL", "Email", "2 days ago"),
  seed("Dara Okafor", "Valley Health", "valley", contactOwners[1], "MQL", "Email", "5 days ago"),
  seed(
    "Elena Sanchez",
    "Cove Logistics",
    "cove",
    contactOwners[4],
    "SQL",
    "Call",
    "3 days ago",
    28000,
  ),
  seed(
    "Hana Kato",
    "Meadow Retail",
    "meadow",
    contactOwners[0],
    "Opportunity",
    "Meeting",
    "1 day ago",
    34000,
    22000,
  ),
  seed(
    "Marcus Hall",
    "Axle Works",
    "axle",
    contactOwners[2],
    "Customer",
    "Meeting",
    "Yesterday",
    42000,
  ),
  seed(
    "Priya Rao",
    "Briar Media",
    "briar",
    contactOwners[0],
    "Opportunity",
    "Automation",
    "2 hours ago",
    69000,
    15000,
  ),
  seed(
    "Ryan Mason",
    "Oriole Software",
    "oriole",
    contactOwners[2],
    "SQL",
    "Automation",
    "6 hours ago",
    31000,
  ),
  seed("Sonia Moore", "Summit Finance", "summit", contactOwners[3], "Lead", "Note", "9 days ago"),
  seed("Tom Wallace", "Cedar Group", "cedar", contactOwners[3], "Lead", "Note", "11 days ago"),
];

export function openValue(row: Contact) {
  return row.deals.reduce((total, dollars) => total + dollars, 0);
}
export function contactAccounts(rows: Contact[]) {
  return [...new Set(rows.map((row) => row.account))].sort();
}
export function contactLists(rows: Contact[]) {
  return [...new Set(rows.flatMap((row) => row.lists))].sort();
}

export type NewContact = {
  name: string;
  email: string;
  account: string;
  owner: string;
  stage: Stage;
};
export type ContactAction =
  | { kind: "new"; person: NewContact }
  | { kind: "owner"; ids: string[]; owner: string }
  | { kind: "list"; ids: string[]; name: string }
  | { kind: "log"; id: string; subject: string; note: string }
  | { kind: "delete"; id: string };

type ContactChange = { ok: false; error: string } | { ok: true; rows: Contact[]; message: string };
const clean = (value: string) => value.trim().replace(/\s+/g, " ");
function known(options: string[], text: string) {
  return (
    options.find((option) => option.toLowerCase() === clean(text).toLowerCase()) ?? clean(text)
  );
}

export function changeContacts(rows: Contact[], action: ContactAction): ContactChange {
  if (action.kind === "new") {
    const person = action.person;
    const name = clean(person.name);
    if (!name || name.length > 80)
      return { ok: false, error: "Enter a name of up to 80 characters." };
    const input = checkAddresses(
      person.email,
      rows.map((row) => row.email),
    );
    if (input.error || input.people.length !== 1 || /[;,\n]/.test(person.email))
      return { ok: false, error: input.error || "Enter one email address." };
    const email = input.people[0].email;
    const account = known(contactAccounts(rows), person.account);
    if (!account || account.length > 80)
      return { ok: false, error: "Enter an account of up to 80 characters." };
    if (!contactOwners.includes(person.owner) || !stages.includes(person.stage))
      return { ok: false, error: "Choose an owner and lifecycle." };
    const item: Contact = {
      id: "new-" + email,
      name,
      email,
      account,
      owner: person.owner,
      stage: person.stage,
      activity: "Added",
      when: "Just now",
      deals: [],
      lists: [],
      emails: [],
    };
    return { ok: true, rows: [item, ...rows], message: "Contact added." };
  }
  const ids = new Set("ids" in action ? action.ids : [action.id]);
  if (!ids.size || rows.filter((row) => ids.has(row.id)).length !== ids.size)
    return { ok: false, error: "Select current contacts first." };
  if (action.kind === "delete")
    return {
      ok: true,
      rows: rows.filter((row) => row.id !== action.id),
      message: "Contact deleted.",
    };
  if (action.kind === "owner") {
    if (!contactOwners.includes(action.owner))
      return { ok: false, error: "Choose an available owner." };
    return {
      ok: true,
      rows: rows.map((row) => (ids.has(row.id) ? { ...row, owner: action.owner } : row)),
      message: "Owner assigned to " + ids.size + (ids.size === 1 ? " contact." : " contacts."),
    };
  }
  if (action.kind === "list") {
    const name = known(contactLists(rows), action.name);
    if (!name || name.length > 48)
      return { ok: false, error: "Enter a list name of up to 48 characters." };
    let added = 0;
    const updated = rows.map((row) => {
      if (!ids.has(row.id) || row.lists.includes(name)) return row;
      added++;
      return { ...row, lists: [...row.lists, name] };
    });
    if (!added) return { ok: false, error: "These contacts already belong to this list." };
    return {
      ok: true,
      rows: updated,
      message: added + (added === 1 ? " contact added to " : " contacts added to ") + name + ".",
    };
  }
  const subject = clean(action.subject);
  if (!subject || subject.length > 100)
    return { ok: false, error: "Enter a subject of up to 100 characters." };
  const note = action.note.trim();
  if (note.length > 500) return { ok: false, error: "Limit the note to 500 characters." };
  return {
    ok: true,
    rows: rows.map((row): Contact =>
      row.id !== action.id
        ? row
        : {
            ...row,
            when: "Just now",
            activity: "Email",
            emails: [{ subject, note }, ...row.emails],
          },
    ),
    message: "Email logged locally. No message was sent.",
  };
}

export function dealAmount(person: Contact) {
  return "$" + openValue(person) / 1000 + "K";
}
