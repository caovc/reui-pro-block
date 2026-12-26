import { strToU8, zipSync } from "fflate";

export type HistoryFile = {
  name: string;
  content: string;
};

// Same single-page PDF structure as receipt-data, for short ASCII sample reports.
function report(text: string) {
  const lines = text.replace(/[^\x20-\x7e\n]/g, "-").split("\n");
  const stream = [
    "BT /F1 11 Tf 48 780 Td 17 TL",
    ...lines.map((line) => "(" + line.replace(/[\\()]/g, "\\$&") + ") Tj T*"),
    "ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = ["0000000000 65535 f "];
  objects.forEach((body, index) => {
    offsets.push(String(pdf.length).padStart(10, "0") + " 00000 n ");
    pdf += index + 1 + " 0 obj\n" + body + "\nendobj\n";
  });
  const start = pdf.length;
  pdf += "xref\n0 " + offsets.length + "\n" + offsets.join("\n") + "\n";
  pdf += "trailer\n<< /Size " + offsets.length + " /Root 1 0 R >>\nstartxref\n" + start + "\n%%EOF";
  return new Blob([pdf], { type: "application/pdf" });
}

function documentFile(content: string) {
  const paragraphs = content.split("\n").map((line) => {
    const text = line.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    return "<w:p><w:r><w:t>" + text + "</w:t></w:r></w:p>";
  });
  const bytes = zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        paragraphs.join("") +
        "</w:body></w:document>",
    ),
  });
  return new Blob([new Uint8Array(bytes)], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

// Generate small, real files on demand. No remote URLs, credentials or network calls.
export function historyBlob({ name, content }: HistoryFile) {
  if (name.endsWith(".pdf")) return report(content);
  if (name.endsWith(".docx")) return documentFile(content);
  if (name.endsWith(".zip")) {
    const bytes = zipSync({ "summary.txt": strToU8(content) });
    return new Blob([new Uint8Array(bytes)], { type: "application/zip" });
  }
  const type = name.endsWith(".json")
    ? "application/json"
    : name.endsWith(".csv")
      ? "text/csv"
      : name.endsWith(".md")
        ? "text/markdown"
        : "text/plain";
  return new Blob([content], { type });
}
