// Reuse the free c-empty-1/15 slot adapter, IconStack and local attachment viewer.
import { ChartNoAxesCombined, Download, FileText, Folder, X } from "lucide-react";
import { IconStack } from "@/components/reui/icon-stack";
import {
  Frame,
  FramePanel,
  FrameTitle,
  FrameHeader,
  FrameDescription,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Item, ItemTitle, ItemContent, ItemDescription, ItemActions } from "@/components/ui/item";
import { formatBytes, type FileUploadActions, type FileUploadState } from "@/hooks/use-file-upload";
import { EmptyHero } from "./empty-variants/first-run/shared";
import { Attachment } from "./history-attachment";
import type { HistoryFile } from "./history-files";
import { downloadContent } from "./navbar-variants/toolbars/download";
import { exportDashboard } from "./dash-shared-csv";
import { duration, workReport, type WeekRow, type WeekDay } from "./dash-worklog-model";

export function BoardFiles({
  briefs,
  upload,
  drive,
  onDrive,
}: {
  briefs: HistoryFile[];
  upload: [FileUploadState, FileUploadActions];
  drive: boolean;
  onDrive: () => void;
}) {
  const [{ files, errors }, actions] = upload;
  const buttons = (
    <div className="flex flex-wrap justify-center gap-2">
      <input {...actions.getInputProps()} className="hidden" aria-label="Attach local files" />
      <Button onClick={actions.openFileDialog}>Upload Files</Button>
      <Button variant="outline" aria-pressed={drive} onClick={onDrive}>
        {drive ? "Disconnect Drive" : "Connect Drive"}
      </Button>
    </div>
  );
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {!briefs.length && !files.length ? (
        <EmptyHero
          media={
            <IconStack>
              <Folder className="size-5" />
            </IconStack>
          }
          className="min-h-[24rem] px-2"
          title="No Files"
          description="Attach files for this rollout."
        >
          {buttons}
        </EmptyHero>
      ) : (
        <Frame>
          <FrameHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <FrameTitle>Rollout files</FrameTitle>
              <FrameDescription>Files and briefs stay in this preview.</FrameDescription>
            </div>
            {buttons}
          </FrameHeader>
          <FramePanel className="grid min-w-0 grid-cols-1 gap-2">
            {briefs.map((brief, index) => (
              <div key={index} className="min-w-0">
                <Attachment file={brief} />
              </div>
            ))}
            {files.map(({ id, file }) => (
              <Item key={id} className="min-w-0" variant="outline">
                <FileText className="size-4" />
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full truncate">{file.name}</ItemTitle>
                  <ItemDescription>{formatBytes(file.size)}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={"Download " + file.name}
                    onClick={() => {
                      if (file instanceof File) downloadContent(file.name, file);
                    }}
                  >
                    <Download />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={"Remove " + file.name}
                    onClick={() => actions.removeFile(id)}
                  >
                    <X />
                  </Button>
                </ItemActions>
              </Item>
            ))}
          </FramePanel>
        </Frame>
      )}
      {drive && (
        <p role="status" className="text-center text-xs text-muted-foreground">
          Drive connected in this local preview. No account or data was accessed.
        </p>
      )}
      {errors.length > 0 && (
        <p role="alert" className="text-center text-sm wrap-anywhere text-destructive">
          {errors.join(" ")}
        </p>
      )}
    </div>
  );
}

export type ReportStyle = "Weekly delivery report" | "Billable hours report";

export function BoardReports({
  days,
  rows,
  style,
  change,
}: {
  days: WeekDay[];
  rows: WeekRow[];
  style: ReportStyle | null;
  change: (style: ReportStyle | null) => void;
}) {
  if (!style)
    return (
      <EmptyHero
        className="min-h-[24rem] px-2"
        media={
          <IconStack>
            <ChartNoAxesCombined className="size-5" />
          </IconStack>
        }
        title="No Reports"
        description="Summarize this week's worklogs for the client."
      >
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => change("Weekly delivery report")}>Build Report</Button>
          <Button variant="outline" onClick={() => change("Billable hours report")}>
            Use Template
          </Button>
        </div>
      </EmptyHero>
    );
  const byClient = style === "Billable hours report";
  const minutes = (row: WeekRow) => (byClient ? row.billable : row.minutes);
  function save() {
    const report = workReport(days, rows);
    const values = byClient
      ? report.filter((row) => row.Type === "Client" || row.Type === "Support")
      : report;
    exportDashboard((byClient ? "billable-" : "worklogs-") + days[0].key, values);
  }
  const total = rows.reduce((sum, row) => sum + minutes(row), 0);
  return (
    <Frame>
      <FrameHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <FrameTitle>{style}</FrameTitle>
          <FrameDescription>
            {days[0].title} – {days[6].title} · {duration(total)}{" "}
            {byClient ? "client and support time" : "tracked"}
          </FrameDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => change(null)}>
            Back
          </Button>
          <Button disabled={byClient && !total} onClick={save}>
            <Download />
            Export CSV
          </Button>
        </div>
      </FrameHeader>
      <FramePanel className="divide-y">
        {rows.map((person) => (
          <div key={person.id} className="flex items-center justify-between gap-3 py-2">
            <p>
              {person.name}
              <span className="block text-xs text-muted-foreground">{person.role}</span>
            </p>
            <strong className="font-medium tabular-nums">{duration(minutes(person))}</strong>
          </div>
        ))}
      </FramePanel>
    </Frame>
  );
}
