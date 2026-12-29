import { parseRecordsCSV } from "../application/empty-variants/first-run/csv.ts";

export const objects = ["Contacts", "Deals"] as const;
export type ImportObject = (typeof objects)[number];
export const ignore = "Do not import";
export const strategies = ["Skip existing", "Update existing", "Create new"] as const;
export type Strategy = (typeof strategies)[number];
export const fields = {
  Contacts: [
    "Full name",
    "Email",
    "Account",
    "Phone",
    "Owner",
    "Lifecycle stage",
    "Lead source",
    "Deal value",
  ],
  Deals: ["Deal name", "Email", "Account", "Phone", "Owner", "Stage", "Lead source", "Deal value"],
};
export const keys = { Contacts: ["Email", "Phone"], Deals: ["Deal name", "Account"] };
export const required = {
  Contacts: ["Full name", "Email", "Owner"],
  Deals: ["Deal name", "Account", "Owner", "Deal value"],
};
export type SheetData = { columns: string[]; rows: string[][] };
export type Values = Partial<Record<string, string>>;
export type Database = Record<ImportObject, Values[]>;
export type Status = "Valid" | "Warning" | "Error";
export type Checked = { cells: Values; status: Status; reason: string };
export const maxRecords = 10_000;
export const maxColumns = 32;
export const maxBytes = 10 * 1024 * 1024;
export function parseLocalCsv(raw: string) {
  if (raw.length > maxBytes) throw new Error("A CSV can be at most 10MB.");
  let delimiters = 0;
  for (const char of raw) {
    if (
      (char === "," || char === "\n" || char === "\r") &&
      ++delimiters > (maxRecords + 1) * (maxColumns + 2)
    )
      throw new Error("Use at most 10,000 records and 32 columns.");
  }
  return parseRecordsCSV(raw, { maxColumns, maxRecords });
}
export function prepareSheets(files: string[][][], header: boolean): SheetData {
  if (!files.length) throw new Error("Choose a CSV or an Excel workbook before continuing.");
  const columns = files[0][0].map((name, index) =>
    header && name.trim() ? name.trim() : "Column " + (index + 1),
  );
  const rows: string[][] = [];
  for (const records of files) {
    if (
      records[0].length !== columns.length ||
      (header && records[0].some((name, i) => name.trim() !== files[0][0][i].trim()))
    )
      throw new Error("Choose spreadsheets with matching column layouts.");
    if (rows.length + records.length - Number(header) > maxRecords)
      throw new Error("Choose up to 10,000 records across all files.");
    for (let i = Number(header); i < records.length; i++) rows.push(records[i]);
  }
  if (!rows.length) throw new Error("Include at least one data row.");
  return { columns, rows };
}

function normalized(value: string) {
  return value.toLowerCase().trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}
export function guessFields(names: string[], target: ImportObject, example = false) {
  const aliases = new Map([
    ["name", fields[target][0]],
    ["contact", fields[target][0]],
    ["company", "Account"],
    ["company name", "Account"],
    ["e mail", "Email"],
    ["email address", "Email"],
    ["telephone", "Phone"],
    ["phone number", "Phone"],
    ["source", "Lead source"],
    ["lifecycle", fields[target][5]],
    ["value", "Deal value"],
    ["amount", "Deal value"],
  ]);
  const used = new Set<string>();
  return names.map((name) => {
    const key = normalized(name);
    const chosen = aliases.get(key) ?? fields[target].find((field) => normalized(field) === key);
    if (!chosen || used.has(chosen) || (example && chosen === "Owner")) return ignore;
    used.add(chosen);
    return chosen;
  });
}
export function mappingIssue(target: ImportObject, map: string[]) {
  const used = new Set<string>();
  for (const field of map) {
    if (field === ignore) continue;
    if (!fields[target].includes(field)) return "Choose a supported CRM field.";
    if (used.has(field)) return field + " is mapped more than once.";
    used.add(field);
  }
  for (const name of required[target])
    if (!used.has(name)) return name + " needs a target field before validation.";
  return "";
}
function classify(cells: Values, target: ImportObject): Checked {
  const missing = required[target].find((field) => !cells[field]?.trim());
  if (missing) return { cells, status: "Error", reason: missing + " is missing." };
  const email = cells.Email;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { cells, status: "Warning", reason: "Review the email address." };
  if (cells.Phone && !/^\d{7,15}$/.test(cells.Phone.replace(/\D/g, "")))
    return { cells, status: "Warning", reason: "Review the phone number." };
  const amount = cells["Deal value"];
  if (amount && !/^\$?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/.test(amount))
    return { cells, status: "Warning", reason: "Review the deal value." };
  return { cells, status: "Valid", reason: "" };
}
export function checkRows(source: SheetData, target: ImportObject, map: string[], key: string) {
  return source.rows.map((row) => {
    const cells: Values = {};
    map.forEach((name, i) => {
      if (name !== ignore && fields[target].includes(name)) cells[name] = row[i]?.trim() ?? "";
    });
    const checked = classify(cells, target);
    if (checked.status === "Valid" && !matchKey(cells, key))
      return { cells, status: "Error" as const, reason: "Missing " + key + " match key." };
    return checked;
  });
}
function matchKey(values: Values, key: string) {
  const value = values[key]?.trim() ?? "";
  return key === "Phone" ? value.replace(/\D/g, "") : normalized(value);
}
export function planImport(rows: Checked[], existing: Values[], key: string, strategy: Strategy) {
  const next = existing.slice();
  const byKey = new Map<string, number>();
  existing.forEach((value, index) => {
    const id = matchKey(value, key);
    if (id && !byKey.has(id)) byKey.set(id, index);
  });
  let valid = 0,
    warnings = 0,
    errors = 0,
    matched = 0,
    skipped = 0,
    created = 0,
    updated = 0;
  for (const row of rows) {
    if (row.status === "Warning") {
      warnings++;
      continue;
    }
    const id = matchKey(row.cells, key);
    if (row.status === "Error" || !id) {
      errors++;
      continue;
    }
    valid++;
    const index = byKey.get(id);
    if (index !== undefined) {
      matched++;
      if (strategy === "Skip existing") {
        skipped++;
        continue;
      }
      if (strategy === "Update existing") {
        next[index] = { ...next[index], ...row.cells };
        updated++;
        continue;
      }
    }
    if (index === undefined) byKey.set(id, next.length);
    next.push(row.cells);
    created++;
  }
  return {
    next,
    valid,
    warnings,
    errors,
    matched,
    skipped,
    created,
    updated,
    imports: created + updated,
  };
}
export type ImportPlan = ReturnType<typeof planImport>;

// These in-memory rows reproduce the public example's validation totals. All
// accepted and rejected records follow the same path as a user-selected file.
const sample = [
  ["Mira Stone", "mira.stone@brightwave.example", "Brightwave Media"],
  ["Sana Qureshi", "sana.q@apexmfg.example", "Apex Manufacturing"],
  ["Alex Johnson", "alex.j@cobaltlog", "Cobalt Logistics"],
  ["Michael Rodriguez", "", "Vertex Health"],
  ["Emma Wilson", "emma.wilson@meridian.example", "Meridian Retail"],
];
export function sampleRows() {
  const header = [
    "Name",
    "Email",
    "Company",
    "Phone",
    "Owner",
    "Lifecycle",
    "Source",
    "Deal value",
  ];
  const rows = Array.from({ length: 1248 }, (_, i) => {
    const n = i + 1;
    const mail =
      i >= 5 && i < 28
        ? "contact" + n + "@demo"
        : i >= 28 && i < 39
          ? ""
          : "contact" + n + "@bricklane.example";
    const [contact, email, company] = sample[i] ?? [
      "Demo Contact " + n,
      mail,
      "Local account " + n,
    ];
    return [
      contact,
      email,
      company,
      i ? "+1 202 555 " + String(n).padStart(4, "0") : "+1 415 555 0142",
      i % 2 ? "Mira Stone" : "Leo Grant",
      "Opportunity",
      "Referral",
      i ? "$" + n * 50 : "$48,000",
    ];
  });
  return [header, ...rows];
}
export function startDatabase(): Database {
  const rows = sampleRows().slice(101, 137);
  return {
    Contacts: rows.map(([name, email, company, phone]) => ({
      "Full name": name,
      Email: email,
      Account: company,
      Phone: phone,
      Owner: "Nora Vale",
    })),
    Deals: [],
  };
}
