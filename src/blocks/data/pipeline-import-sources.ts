// ReUI's free file-upload hook supplies selection, drop events, byte limits,
// input state, error reporting and removal. Only tabular files are read.
import { useMemo, useRef, useState } from "react";
import { useFileUpload, type FileWithPreview } from "@/hooks/use-file-upload";
import { maxBytes, parseLocalCsv, prepareSheets, sampleRows } from "./pipeline-import-model";
import { readWorkbook } from "./pipeline-import-workbook";

type ReadResult = { records?: string[][]; error?: string };
export type Source = ReadResult & {
  id: string;
  name: string;
  size: number;
  kind: string;
  pending?: boolean;
};

function examples(): Source[] {
  return [
    {
      id: "contacts",
      name: "northstar-contacts.csv",
      size: 2_464_154,
      kind: "CSV",
      records: sampleRows(),
    },
    { id: "logos", name: "account-logos.png", size: 684_001, kind: "Image" },
  ];
}
function tabular(name: string) {
  return /\.(csv|xlsx)$/i.test(name);
}
function label(name: string) {
  if (/\.csv$/i.test(name)) return "CSV";
  if (/\.xlsx$/i.test(name)) return "Excel";
  if (/\.pdf$/i.test(name)) return "PDF";
  return "Image";
}
async function read(file: File): Promise<ReadResult> {
  try {
    const records = /\.csv$/i.test(file.name)
      ? parseLocalCsv(await file.text())
      : readWorkbook(new Uint8Array(await file.arrayBuffer()));
    return { records };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Cannot read this file." };
  }
}
export function useImportSources(header: boolean) {
  const [sample, seed] = useState(examples);
  const [readings, store] = useState<Record<string, ReadResult>>({});
  const active = useRef(new Set<string>());
  function added(entries: FileWithPreview[]) {
    if (entries.some((entry) => tabular(entry.file.name))) seed([]);
    for (const { file, id, preview } of entries) {
      if (preview && file instanceof File) URL.revokeObjectURL(preview);
      if (file instanceof File && tabular(file.name)) {
        active.current.add(id);
        void read(file).then((result) => {
          if (active.current.delete(id)) store((current) => ({ ...current, [id]: result }));
        });
      }
    }
  }
  const [{ files, errors, isDragging }, actions] = useFileUpload({
    multiple: true,
    maxFiles: 8,
    maxSize: maxBytes,
    accept: ".csv,.xlsx,.pdf,.jpg,.jpeg,.png",
    onFilesAdded: added,
  });
  const sources = useMemo<Source[]>(
    () => [
      ...sample,
      ...files.map(({ file, id }) => ({
        id,
        name: file.name,
        size: file.size,
        kind: label(file.name),
        pending: tabular(file.name) && !readings[id],
        ...readings[id],
      })),
    ],
    [sample, files, readings],
  );
  const prepared = useMemo(() => {
    const reading = sources.some((item) => item.pending);
    const failure = sources.find((item) => item.error);
    if (reading || failure)
      return {
        data: null,
        error: reading
          ? "Wait for the files to finish loading."
          : (failure?.error ?? "Cannot read these files."),
      };
    try {
      const records = sources.flatMap((item) => (item.records ? [item.records] : []));
      return { data: prepareSheets(records, header), error: "" };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : "Cannot read the worksheet.",
      };
    }
  }, [sources, header]);
  function remove(id: string) {
    active.current.delete(id);
    seed((current) => current.filter((item) => item.id !== id));
    actions.removeFile(id);
    store((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }
  function clear() {
    active.current.clear();
    actions.clearFiles();
    seed([]);
    store({});
  }
  const first =
    sources.find((item) => item.records)?.name ?? sources[0]?.name ?? "No files selected";
  const name =
    first +
    (sources.length > 1
      ? " + " + (sources.length - 1) + (sources.length === 2 ? " file" : " files")
      : "");
  return {
    sources,
    name,
    isDragging,
    actions,
    errors,
    remove,
    clear,
    example: sample.some((item) => item.id === "contacts"),
    ...prepared,
  };
}
export type ImportSources = ReturnType<typeof useImportSources>;
