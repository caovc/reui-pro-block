import { strToU8, zipSync } from "fflate";

const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const sheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const packageSchema = "http://schemas.openxmlformats.org/package/2006";
const workbook = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const worksheet = "application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet";

function relationship(type: string, target: string) {
  return strToU8(
    '<Relationships xmlns="' +
      packageSchema +
      '/relationships">' +
      '<Relationship Id="rId1" Type="' +
      office +
      "/" +
      type +
      '" Target="' +
      target +
      '"/>' +
      "</Relationships>",
  );
}

// Preserve numbers as numbers. Inline strings never become executable formulas.
function cell(value: string | number) {
  if (typeof value === "number" && Number.isFinite(value)) return "<c><v>" + value + "</v></c>";
  const text = String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return '<c t="inlineStr"><is><t xml:space="preserve">' + text + "</t></is></c>";
}

// A single, unstyled OOXML worksheet. The existing history-files helper
// packages Word documents and simple PDFs but has no spreadsheet writer.
export function usageWorkbook(rows: (string | number)[][]) {
  const bytes = zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="' +
        packageSchema +
        '/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="' +
        workbook +
        '.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="' +
        worksheet +
        '+xml"/>' +
        "</Types>",
    ),
    "_rels/.rels": relationship("officeDocument", "xl/workbook.xml"),
    "xl/_rels/workbook.xml.rels": relationship("worksheet", "worksheets/sheet1.xml"),
    "xl/workbook.xml": strToU8(
      '<workbook xmlns="' +
        sheet +
        '" xmlns:r="' +
        office +
        '">' +
        '<sheets><sheet name="Usage events" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      '<worksheet xmlns="' +
        sheet +
        '">' +
        '<cols><col min="1" max="12" width="23" customWidth="1"/></cols>' +
        "<sheetData>" +
        rows.map((row) => "<row>" + row.map(cell).join("") + "</row>").join("") +
        "</sheetData></worksheet>",
    ),
  });
  return new Blob([new Uint8Array(bytes)], { type: workbook });
}
