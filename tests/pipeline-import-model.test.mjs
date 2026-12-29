import test from "node:test";
import assert from "node:assert/strict";
import { strToU8, zipSync } from "fflate";
import {
  checkRows,
  guessFields,
  ignore,
  mappingIssue,
  maxBytes,
  parseLocalCsv,
  planImport,
  prepareSheets,
  sampleRows,
  startDatabase,
  strategies,
} from "../src/blocks/data/pipeline-import-model.ts";
import { worksheetParts } from "../src/blocks/data/pipeline-import-workbook.ts";
import { usageWorkbook } from "../src/blocks/data/meter-workbook.ts";

test("A required owner blocks mapping even on direct wizard navigation", () => {
  const source = prepareSheets([sampleRows()], true);
  const map = guessFields(source.columns, "Contacts", true);
  assert.deepEqual(map, [
    "Full name",
    "Email",
    "Account",
    "Phone",
    ignore,
    "Lifecycle stage",
    "Lead source",
    "Deal value",
  ]);
  assert.equal(mappingIssue("Contacts", map), "Owner needs a target field before validation.");
  map[4] = "Email";
  assert.equal(mappingIssue("Contacts", map), "Email is mapped more than once.");
  map[4] = "Owner";
  assert.equal(mappingIssue("Contacts", map), "");
  assert.equal(mappingIssue("Deals", map), "Choose a supported CRM field.");
});

test("The 1,248-row example computes valid, warning, error and match counts from cell values", () => {
  const source = prepareSheets([sampleRows()], true);
  const map = guessFields(source.columns, "Contacts");
  const rows = checkRows(source, "Contacts", map, "Email");
  const { Contacts: existing } = startDatabase();
  assert.equal(existing.length, 36);
  assert.deepEqual(
    rows.slice(0, 5).map((row) => row.status),
    ["Valid", "Valid", "Warning", "Error", "Valid"],
  );
  const [skip, update, create] = strategies.map((value) =>
    planImport(rows, existing, "Email", value),
  );
  for (const plan of [skip, update, create]) {
    assert.deepEqual([plan.valid, plan.warnings, plan.errors, plan.matched], [1212, 24, 12, 36]);
    assert.equal(plan.imports + plan.skipped + plan.warnings + plan.errors, source.rows.length);
  }
  assert.deepEqual([skip.imports, skip.skipped, skip.next.length], [1176, 36, 1212]);
  assert.deepEqual(
    [update.imports, update.created, update.updated, update.next.length],
    [1212, 1176, 36, 1212],
  );
  assert.deepEqual([create.imports, create.created, create.next.length], [1212, 1212, 1248]);
  assert.equal(existing[0].Owner, "Nora Vale");
  assert.equal(skip.next[0].Owner, "Nora Vale");
  assert.equal(update.next[0].Owner, "Leo Grant");
  assert.equal(planImport(rows, skip.next, "Email", "Skip existing").skipped, 1212);
});

test("Real CSV records retain quoted delimiters, empty cells and multiline fields", () => {
  const csv =
    '\uFEFFName,Email,Company,Phone,Owner\r\n"Rose, Morgan",r@example.com,"A ""quote""\nLabs",+1 414 555 0101,Sana\r\n"Morgan",R@example.com,,+1 414 555 0102,Leo';
  const records = parseLocalCsv(csv);
  assert.deepEqual(records[1], [
    "Rose, Morgan",
    "r@example.com",
    'A "quote"\nLabs',
    "+1 414 555 0101",
    "Sana",
  ]);
  const source = prepareSheets([records], true);
  const map = guessFields(source.columns, "Contacts");
  const rows = checkRows(source, "Contacts", map, "Email");
  const email = planImport(rows, [], "Email", "Update existing");
  assert.deepEqual([email.created, email.updated, email.next[0].Owner], [1, 1, "Leo"]);
  const phone = planImport(rows, [{ Phone: "14145550101" }], "Phone", "Skip existing");
  assert.deepEqual([phone.created, phone.skipped, phone.matched], [1, 1, 1]);
  const raw = prepareSheets([records], false);
  assert.equal(raw.rows[0][0], "Name");
  assert.deepEqual(guessFields(raw.columns, "Contacts"), Array(5).fill(ignore));
});

test("Multiple sheets must match and validation rejects malformed input", () => {
  const rows = parseLocalCsv("Name,Email,Owner\nLocal,l@example.test,Mira");
  assert.equal(prepareSheets([rows, rows], true).rows.length, 2);
  assert.throws(
    () =>
      prepareSheets(
        [
          rows,
          [
            ["Other", "Email", "Owner"],
            ["a", "b", "c"],
          ],
        ],
        true,
      ),
    /matching column/,
  );
  assert.throws(() => prepareSheets([], true), /CSV or an Excel/);
  assert.throws(() => parseLocalCsv('name,email\n"missing'), /closing quote/);
  assert.throws(() => parseLocalCsv("name,email\none"), /same number/);
  assert.throws(() => parseLocalCsv("x".repeat(maxBytes + 1)), /10MB/);
  assert.throws(() => parseLocalCsv("a\n" + "x\n".repeat(10001)), /10,000|10000/);
  assert.throws(
    () => parseLocalCsv(["x,".repeat(32) + "y", "1,".repeat(32) + "2"].join("\n")),
    /32 columns/,
  );
  assert.throws(
    () => prepareSheets([Array(6000).fill(["one"]), Array(6000).fill(["two"])], false),
    /10,000/,
  );
});

test("Deal field validation and keys are independent of contact records", () => {
  const data = prepareSheets(
    [
      parseLocalCsv(
        'name,company,owner,amount\n"Local deal",Oak,Ana,"$17,400"\nTrial,Oak,Bo,bad\nSmall,,Bo,3',
      ),
    ],
    true,
  );
  const map = guessFields(data.columns, "Deals");
  assert.deepEqual(map, ["Deal name", "Account", "Owner", "Deal value"]);
  assert.equal(mappingIssue("Deals", map), "");
  const rows = checkRows(data, "Deals", map, "Deal name");
  assert.deepEqual(
    rows.map((row) => row.status),
    ["Valid", "Warning", "Error"],
  );
  assert.equal(planImport(rows, [], "Deal name", "Skip existing").imports, 1);
  assert.equal(checkRows(data, "Deals", map, "Phone")[0].status, "Error");
});

test("Excel reader accepts the local workbook format and never needs external parts", async () => {
  const generated = usageWorkbook([
    ["Name", "Owner", "Amount"],
    ["Morgan", "Ana", 600],
  ]);
  const { data, shared } = worksheetParts(new Uint8Array(await generated.arrayBuffer()));
  assert.match(data, /Morgan/);
  assert.match(data, /<v>600<\/v>/);
  assert.equal(shared, undefined);
  const safe = zipSync({
    "xl/worksheets/sheet1.xml": strToU8("<worksheet/>"),
    "xl/sharedStrings.xml": strToU8("<sst/>"),
    "xl/externalLinks/a.xml": strToU8("<never/>"),
  });
  assert.deepEqual(worksheetParts(safe), { data: "<worksheet/>", shared: "<sst/>" });
  assert.throws(() => worksheetParts(zipSync({ "only.xml": strToU8("<none/>") })), /missing/);
  assert.throws(
    () =>
      worksheetParts(
        zipSync({ "xl/worksheets/sheet1.xml": strToU8("<!DOCTYPE test><worksheet/>") }),
      ),
    /declarations/,
  );
});
