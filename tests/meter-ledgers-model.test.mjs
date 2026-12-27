import assert from "node:assert/strict";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import {
  changeInvoices,
  createInvoice,
  dueLabel,
  invoiceDraft,
  invoiceExport,
  paymentState,
  statement,
  statementInvoices,
} from "../src/blocks/data/meter-invoices-model.ts";
import {
  scopeEvents,
  usageEvents,
  usageQuantity,
  usageReport,
} from "../src/blocks/data/meter-usage-model.ts";
import { usageWorkbook } from "../src/blocks/data/meter-workbook.ts";

test("Statement ages invoices at the demo date and accounts for an exact-cent void", () => {
  const rows = statementInvoices();
  const summary = statement(rows);
  assert.equal(rows.length, 16);
  assert.equal(summary.open.length, 7);
  assert.equal(summary.late.length, 2);
  assert.equal(summary.oldest, 18);
  assert.equal(dueLabel(rows[0]), "18d overdue");
  assert.equal(dueLabel(rows[2]), "Due in 3d");
  assert.equal(summary.total, summary.overdue + summary.current);
  assert.equal(summary.paid, 4946000);
  const changed = changeInvoices(rows, [rows[0].id, rows[10].id], { type: "void" });
  assert.equal(paymentState(changed[0]), "Void");
  assert.equal(paymentState(changed[10]), "Paid");
  assert.equal(statement(changed).total, summary.total - rows[0].total);
  assert.equal(statement(changed).oldest, 6);
  assert.equal(statement(changed).paid, summary.paid);
  assert.equal(paymentState(rows[0]), "Past due");
});

test("Collector changes and recovery only affect the chosen outstanding and past due records", () => {
  const rows = statementInvoices();
  const assigned = changeInvoices(rows, [rows[0].id, rows[11].id], {
    type: "assign",
    owner: "ren",
    remind: true,
  });
  assert.equal(invoiceExport(assigned[0]).Collector, "Ren Alvarez");
  assert.equal(assigned[0].events.at(-1).type, "reminder");
  assert.equal(assigned[1], rows[1]);
  assert.equal(assigned[11], rows[11]);
  const ids = assigned.map((row) => row.id);
  const recovered = changeInvoices(assigned, ids, { type: "recover" });
  assert.equal(
    recovered.filter((row) => row.events.some((event) => event.type === "collections")).length,
    2,
  );
  assert.deepEqual(changeInvoices(recovered, ids, { type: "recover" }), recovered);
  assert.equal(statement(recovered).total, statement(rows).total);
});

test("New invoices validate amounts, dates and account references before updating totals", () => {
  const rows = statementInvoices();
  const draft = { ...invoiceDraft, amount: "249.95" };
  for (const override of [
    { amount: "0" },
    { amount: "12.456" },
    { amount: "-1" },
    { amount: "20e3" },
    { memo: "  " },
    { customer: "missing" },
    { owner: "missing" },
    { due: "2026-06-31" },
    { due: "2026-05-31" },
  ]) {
    assert.equal(typeof createInvoice(rows, { ...draft, ...override }), "string");
  }
  const fresh = createInvoice(rows, draft);
  assert.equal(fresh.total, 24995);
  assert.equal(invoiceExport(fresh).USD, "249.95");
  assert.ok(!rows.some((row) => row.id === fresh.id));
  assert.equal(statement([...rows, fresh]).total, statement(rows).total + 24995);
});

test("Meter scope, inclusive dates, threshold and units all use the same forty records", () => {
  assert.equal(usageEvents.length, 40);
  assert.equal(new Set(usageEvents.map((item) => item.id)).size, 40);
  const api = scopeEvents("API Calls", "2026-06-09", "2026-06-12");
  assert.equal(api.length, 5);
  assert.equal(api[0].allowance, "Within");
  assert.equal(api.at(-1).allowance, "Over");
  assert.equal(usageQuantity(api[0]), "218K calls");
  assert.equal(api[0].cents, 43600);
  assert.equal(scopeEvents("Storage", "2026-06-09", "2026-06-12").length, 10);
  assert.equal(scopeEvents("Storage", "2026-06-12", "2026-06-12").length, 4);
  assert.equal(scopeEvents("GPU Minutes", "2026-06-09", "2026-06-12").length, 0);
  assert.equal(scopeEvents("All Meters", "2026-06-11", "2026-06-12").length, 24);
});

test("CSV, Excel and PDF reports reflect only the selected events, with numeric workbook cells", async () => {
  const selected = usageEvents.slice(0, 2);
  for (const mode of ["CSV", "Excel", "PDF"]) {
    const { name, blob } = usageReport(mode, selected, "All Meters");
    const content =
      mode === "Excel"
        ? strFromU8(unzipSync(new Uint8Array(await blob.arrayBuffer()))["xl/worksheets/sheet1.xml"])
        : await blob.text();
    assert.ok(content.includes(selected[0].id) && content.includes(selected[1].id));
    assert.ok(!content.includes(usageEvents[2].id));
    if (mode === "Excel") {
      assert.equal(name, "usage-events.xlsx");
      assert.ok(content.includes("<v>218000</v>"));
      assert.ok(content.includes("<v>436</v>"));
    } else if (mode === "PDF") {
      assert.equal(blob.type, "application/pdf");
      assert.ok(content.startsWith("%PDF-1.4") && content.endsWith("%%EOF"));
      const crossReference = Number(content.split("startxref\n").at(-1).split("\n")[0]);
      assert.ok(content.slice(crossReference).startsWith("xref"));
    } else {
      assert.equal(blob.type, "text/csv");
      assert.equal(content.split("\r\n").length, 3);
    }
  }
});

test("Excel preserves literal strings and escapes XML without executable formulas", async () => {
  const blob = usageWorkbook([["=SUM(1,2)", "A&B <Studio>", 15]]);
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  const xml = strFromU8(files["xl/worksheets/sheet1.xml"]);
  assert.ok(xml.includes("=SUM(1,2)"));
  assert.ok(xml.includes("A&amp;B &lt;Studio&gt;"));
  assert.ok(!xml.includes("<f>"));
  assert.ok(xml.includes("<v>15</v>"));
});
