// Delivery board composed from native ReUI and the existing Navbar and Empty
// adapters. The entire preview shares one in-memory day ledger.
import { useMemo, useRef, useState } from "react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { useFileUpload } from "@/hooks/use-file-upload";
import type { HistoryFile } from "./history-files";
import WorklogGrid from "./dash-worklog-grid";
import WorklogHeader from "./dash-worklog-header";
import {
  coworkers,
  emptyFilters,
  firstWeek,
  logKey,
  seedLedger,
  weekDays,
  weekRows,
} from "./dash-worklog-model";
import { AccountSummary, DeliveryTools } from "./dash-worklog-panels";
import { BoardFiles, BoardReports, type ReportStyle } from "./dash-worklog-tabs";

export default function WorklogDashboard({ block }: { block: BlockMeta }) {
  const [tab, setTab] = useState("Overview");
  const [week, setWeek] = useState(firstWeek);
  const [ledger, setLedger] = useState(seedLedger);
  const [filters, setFilters] = useState(emptyFilters);
  const [active, setActive] = useState<string[]>([]);
  const [briefs, setBriefs] = useState<HistoryFile[]>([]);
  const [report, setReport] = useState<ReportStyle | null>(null);
  const root = useRef<HTMLElement>(null);
  const days = useMemo(() => weekDays(week), [week]);
  const rows = useMemo(() => weekRows(days, ledger), [days, ledger]);
  const upload = useFileUpload({
    multiple: true,
    onFilesAdded: (files) => {
      // File rows download the original Blob and never render remote or embedded content.
      for (const file of files) if (file.preview) URL.revokeObjectURL(file.preview);
    },
  });

  function toggle(name: string) {
    setActive((current) =>
      current.includes(name) ? current.filter((value) => value !== name) : [...current, name],
    );
  }
  function locate(owner?: string) {
    if (owner) setFilters({ ...emptyFilters, query: owner });
    setTab("Worklog");
    requestAnimationFrame(() => {
      root.current
        ?.querySelector<HTMLInputElement>('[aria-label="Search people by name or role"]')
        ?.focus();
    });
  }

  return (
    <TooltipProvider>
      <section
        aria-label={block.name}
        ref={root}
        className="reui-reference mx-auto w-full max-w-[83rem] min-w-0 px-3 py-3 text-sm sm:p-6"
      >
        <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-6">
          <WorklogHeader
            tab={tab}
            onTab={setTab}
            onSearch={() => locate()}
            onCreate={(name, body) => {
              setBriefs((previous) => [{ name: name + ".txt", content: body }, ...previous]);
              setTab("Files");
            }}
          />
          {["Overview", "Worklog"].map((section) => (
            <TabsContent key={section} value={section} className="min-w-0">
              {section === tab && (
                <div className="grid min-w-0 grid-cols-1 gap-4">
                  {section === "Overview" && (
                    <AccountSummary onOwner={() => locate(coworkers[0].name)} />
                  )}
                  <WorklogGrid
                    week={week}
                    days={days}
                    rows={rows}
                    expanded={section === "Worklog"}
                    filters={filters}
                    onFilter={setFilters}
                    onWeek={setWeek}
                    onSave={(person, day, entry) =>
                      setLedger((current) => ({ ...current, [logKey(person.id, day)]: entry }))
                    }
                  />
                  {section === "Overview" && <DeliveryTools active={active} toggle={toggle} />}
                </div>
              )}
            </TabsContent>
          ))}
          <TabsContent value="Files" className="min-w-0">
            <BoardFiles
              briefs={briefs}
              upload={upload}
              drive={active.includes("Drive")}
              onDrive={() => toggle("Drive")}
            />
          </TabsContent>
          <TabsContent value="Reports" className="min-w-0">
            <BoardReports days={days} rows={rows} style={report} change={setReport} />
          </TabsContent>
        </Tabs>
      </section>
    </TooltipProvider>
  );
}
