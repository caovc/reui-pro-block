import { Unzip, UnzipInflate } from "fflate";
import { maxBytes, maxColumns, maxRecords } from "./pipeline-import-model.ts";

// A bounded local reader for plain Excel tables. Only worksheet values and
// shared strings are consumed. There is no formula evaluation or link loading.
const sheetPath = "xl/worksheets/sheet1.xml";
const stringPath = "xl/sharedStrings.xml";
export function worksheetParts(bytes: Uint8Array) {
  if (bytes.byteLength > maxBytes) throw new Error("Choose an Excel file up to 10MB.");
  const documents = new Map<string, string>();
  let total = 0;
  const archive = new Unzip((file) => {
    if (file.name !== sheetPath && file.name !== stringPath) return;
    if (documents.has(file.name))
      throw new Error("The workbook contains repeated worksheet parts.");
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let xml = "";
    file.ondata = (error, chunk, final) => {
      if (error) throw error;
      total += chunk.byteLength;
      if (total > 16 * 1024 * 1024)
        throw new Error("Choose a smaller workbook. The expanded worksheet exceeds 16MB.");
      xml += decoder.decode(chunk, { stream: !final });
      if (final) {
        if (/<!(?:ENTITY|DOCTYPE)\b/i.test(xml))
          throw new Error("XML entity declarations are unsupported.");
        documents.set(file.name, xml);
      }
    };
    file.start();
  });
  archive.register(UnzipInflate);
  const chunk = 4096;
  for (let i = 0; i < bytes.length; i += chunk) {
    archive.push(bytes.subarray(i, i + chunk), i + chunk >= bytes.length);
  }
  const data = documents.get(sheetPath);
  if (!data)
    throw new Error("The first Excel worksheet is missing. Export it as CSV and try again.");
  return { data, shared: documents.get(stringPath) };
}

function parseXml(text: string, root: string) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.documentElement.localName !== root || doc.querySelector("parsererror"))
    throw new Error("The Excel worksheet could not be read.");
  return doc;
}
function columnOf(reference: string | null, index: number) {
  if (!reference) return index;
  const parts = /^([A-Z]+)\d+$/i.exec(reference);
  if (!parts) throw new Error("The workbook includes an invalid cell reference.");
  let value = 0;
  for (const letter of parts[1].toUpperCase()) value = value * 26 + letter.charCodeAt(0) - 64;
  return value - 1;
}

export function readWorkbook(bytes: Uint8Array) {
  const { data, shared } = worksheetParts(bytes);
  const strings = shared
    ? Array.from(
        parseXml(shared, "sst").getElementsByTagNameNS("*", "si"),
        (item) => item.textContent?.trim() ?? "",
      )
    : [];
  const sheet = parseXml(data, "worksheet");
  const result: string[][] = [];
  let width = 0;
  for (const row of sheet.getElementsByTagNameNS("*", "row")) {
    const values: string[] = [];
    for (const cell of row.children) {
      if (cell.localName !== "c") continue;
      const column = columnOf(cell.getAttribute("r"), values.length);
      if (column >= maxColumns) throw new Error("This preview accepts up to 32 columns.");
      const type = cell.getAttribute("t");
      if (cell.getElementsByTagNameNS("*", "f").length)
        throw new Error("Export Excel formulas as values before importing.");
      const raw = (
        cell.getElementsByTagNameNS("*", type === "inlineStr" ? "is" : "v")[0]?.textContent ?? ""
      ).trim();
      if (type === "s" && (!/^\d+$/.test(raw) || strings[Number(raw)] === undefined))
        throw new Error("A worksheet cell refers to an unreadable string.");
      values[column] = type === "s" ? strings[Number(raw)] : raw;
    }
    if (!values.some(Boolean)) continue;
    result.push(values);
    width = Math.max(width, values.length);
    if (result.length > maxRecords + 1)
      throw new Error("This preview accepts up to 10,000 records.");
  }
  if (result.length < 2) throw new Error("Include a header row and at least one record.");
  return result.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? ""));
}
