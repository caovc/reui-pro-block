// Free ReUI Gantt, data-grid, filters, date-selector and signature-pad
// share one local reservation ledger. No guest or billing services are called.
import { Undo2, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BlockProps } from "@/data/types";
import { StayConfirmation, StaySheet } from "./dispatchdesk-rooms-detail";
import { StayEditor } from "./dispatchdesk-rooms-fields";
import { RoomGantt, type RoomDesk } from "./dispatchdesk-rooms-gantt";
import {
  blankStay,
  initialStays,
  saveStay,
  today,
  type Action,
  type Stay,
} from "./dispatchdesk-rooms-model";
import { RoomSummary } from "./dispatchdesk-rooms-summary";
import { RoomWorklist } from "./dispatchdesk-rooms-worklist";

type Panel = { mode: "view" | "edit" | Action; stay: Stay; anchor: HTMLElement | null };
type Notice = { message: string; previous?: Stay[] };

export default function RoomReservations({ block }: BlockProps) {
  const [day, changeDay] = useState(today);
  const [rows, setRows] = useState(initialStays);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const nextId = useRef(5000);
  const root = useRef<HTMLHeadingElement>(null);
  const close = () => setPanel(null);
  const commit = (next: Stay[], message: string) => {
    setNotice({ message, previous: rows });
    setRows(next);
    close();
  };
  const save = (stay: Stay, change: string) => {
    const result = saveStay(rows, stay, change);
    if (result.error) {
      setNotice({ message: result.error });
      return;
    }
    commit(result.rows, change + " · " + stay.name + " · " + stay.room);
  };
  const desk: RoomDesk = {
    day,
    rows,
    start(anchor, kind, room = "", date = day, length = 1) {
      const id = "BL-26-" + nextId.current++;
      const stay = blankStay(id, date, room, length, kind === "block");
      if (kind === "walk") stay.channel = "Walk-in";
      setPanel({ mode: "edit", stay, anchor: anchor ?? root.current });
    },
    view(stay, anchor, mode = "view") {
      setPanel({ stay, anchor: anchor ?? root.current, mode });
    },
  };
  const common = { rows, day, commit, close };
  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto grid w-full max-w-[82rem] min-w-0 gap-4 bg-background p-4 text-sm text-foreground sm:py-6"
    >
      <h1 tabIndex={-1} className="sr-only" ref={root}>
        Bricklane House reservation board
      </h1>
      <RoomSummary rows={rows} day={day} />
      <RoomGantt desk={desk} changeDay={changeDay} move={(stay) => save(stay, "Stay moved")} />
      <RoomWorklist desk={desk} />
      <p className="text-xs text-muted-foreground">
        Fictional guests and local sample rates. Changes last until you reload this page.
      </p>
      {notice && (
        <div className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-md items-center gap-2 rounded-lg border bg-popover p-2 text-sm text-popover-foreground shadow-lg">
          <p
            className="me-auto min-w-0 ps-1 wrap-anywhere"
            role={notice.previous ? "status" : "alert"}
          >
            {notice.message}
          </p>
          {notice.previous && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (notice.previous) setRows(notice.previous);
                setNotice(null);
              }}
            >
              <Undo2 />
              Undo
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Dismiss notice"
            onClick={() => setNotice(null)}
          >
            <X />
          </Button>
        </div>
      )}
      {panel &&
        (panel.mode === "edit" ? (
          <StayEditor
            initial={panel.stay}
            rows={rows}
            anchor={panel.anchor}
            close={close}
            save={(stay) =>
              save(
                stay,
                rows.includes(panel.stay)
                  ? "Changes saved"
                  : stay.status === "Maintenance block"
                    ? "Maintenance scheduled"
                    : "Reservation created",
              )
            }
          />
        ) : panel.mode === "view" ? (
          <StaySheet {...common} {...panel} edit={() => setPanel({ ...panel, mode: "edit" })} />
        ) : (
          <StayConfirmation {...common} {...panel} action={panel.mode} />
        ))}
    </main>
  );
}
