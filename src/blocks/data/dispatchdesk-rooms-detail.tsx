// Local reservation detail follows free ReUI c-sheet-4 and c-tabs-7.
// The official SignaturePad owns pointer input, keyboard undo and clearing.
// MIT (c) 2025 Keenthemes Inc. The desk stores no ink or real payments.
import { CalendarX2, Ellipsis, KeyRound, LogOut, Pencil, Wrench } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Timeline,
  TimelineItem,
  TimelineHeader,
  TimelineTitle,
  TimelineIndicator,
  TimelineSeparator,
} from "@/components/reui/timeline";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { DashboardDialog } from "../application/dash-shared";
import { MetricMenu } from "../application/metrics-gauge-menu";
import {
  SignaturePad,
  SignaturePadArea,
  SignaturePadGuide,
  SignaturePadControls,
  SignaturePadClear,
  SignaturePadUndo,
  SignaturePadPlaceholder,
} from "./dispatchdesk-signature-pad";
import { DispatchFrame } from "./dispatchdesk-sheet";
import { DotBadge, GridTabs } from "./grid-advanced-shared";
import { copyLedgerId } from "./ops-ledger";
import {
  balance,
  bill,
  changeStatus,
  dayText,
  euros,
  findRoom,
  nights,
  nightsText,
  type Action,
  type Stay,
} from "./dispatchdesk-rooms-model";

function Details({ pairs }: { pairs: [string, string][] }) {
  return (
    <dl className="grid grid-cols-[minmax(4rem,34%)_minmax(0,1fr)] items-start gap-3 text-sm">
      {pairs.map(([field, value]) => (
        <div key={field} className="contents">
          <dt className="text-muted-foreground">{field}</dt>
          <dd className="wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const roomName = (stay: Stay) => stay.room + ", " + findRoom(stay.room)!.type;
const party = (stay: Stay) =>
  stay.adults +
  (stay.adults === 1 ? " adult" : " adults") +
  (stay.children ? ", " + stay.children + (stay.children === 1 ? " child" : " children") : "");

function GuestMark({ stay }: { stay: Stay }) {
  return (
    <Avatar className="shrink-0">
      <AvatarFallback className="text-xs">
        {stay.status === "Maintenance block" ? (
          <Wrench className="size-4" />
        ) : (
          stay.name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
        )}
      </AvatarFallback>
    </Avatar>
  );
}

function StayOverview({ stay, rows }: { stay: Stay; rows: Stay[] }) {
  const block = stay.status === "Maintenance block";
  const profile = rows.filter(
    (s) => s.name === stay.name && s.status !== "Cancelled" && s.status !== "Maintenance block",
  );
  return (
    <>
      <DispatchFrame title={block ? "Window" : "Stay"}>
        <Details
          pairs={[
            [block ? "From" : "Arrival", dayText(stay.start)],
            [block ? "Back on sale" : "Departure", dayText(stay.end)],
            ["Nights", nightsText(nights(stay))],
            ["Room", roomName(stay) + ", " + findRoom(stay.room)!.beds],
            ...(!block
              ? ([
                  ["Guests", party(stay)],
                  ["Rate plan", stay.plan],
                  ["Channel", stay.channel],
                ] as [string, string][])
              : []),
          ]}
        />
      </DispatchFrame>
      {!block && (
        <DispatchFrame
          title="Guest"
          actions={
            <span className="text-xs text-muted-foreground">
              {profile.length === 1 ? "First stay with us" : profile.length + " stays with us"}
            </span>
          }
        >
          <Details
            pairs={[
              ["Email", stay.email || "Not provided"],
              ["Phone", stay.id === "BL-26-4101" ? "+1 202 555 0101" : "Not provided"],
              ["Country", stay.country],
              ["Loyalty", stay.vip ? "Gold" : "No tier"],
            ]}
          />
        </DispatchFrame>
      )}
      {stay.note && (
        <DispatchFrame title="Desk Note">
          <p className="text-muted-foreground wrap-anywhere">{stay.note}</p>
        </DispatchFrame>
      )}
    </>
  );
}

type Confirm = (action: Action, trigger: HTMLElement | null) => void;

function Folio({ stay, confirm }: { stay: Stay; confirm: Confirm }) {
  const due = balance(stay);
  return (
    <DispatchFrame title="Charges">
      <Details
        pairs={[
          [nightsText(nights(stay)) + " at " + euros(stay.price), euros(nights(stay) * stay.price)],
          ...(stay.parking ? [["Parking", euros(stay.parking)] as [string, string]] : []),
          ["Total", euros(bill(stay))],
          ["Payment", due === 0 ? "Paid" : euros(stay.paid)],
          ...(due
            ? [[due > 0 ? "Balance due" : "Credit", euros(Math.abs(due))] as [string, string]]
            : []),
        ]}
      />
      {due !== 0 && ["Checked in", "Confirmed"].includes(stay.status) && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={(e) => confirm("Settle folio", e.currentTarget)}
        >
          Settle folio
        </Button>
      )}
    </DispatchFrame>
  );
}

function Lifecycle({ stay }: { stay: Stay }) {
  const future =
    stay.status === "Confirmed"
      ? ["Checked in", "Checked out"]
      : stay.status === "Checked in"
        ? ["Checked out"]
        : [];
  return (
    <DispatchFrame title="Lifecycle">
      <Timeline value={stay.activity.length} className="ms-3">
        {[...stay.activity, ...future].map((event, i) => (
          <TimelineItem key={event + "-" + i} step={i + 1} className="pb-5 last:pb-0">
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineIndicator />
              <TimelineTitle className="flex flex-1 items-center justify-between gap-3 text-sm">
                {event}
                {i >= stay.activity.length && (
                  <span className="text-xs font-normal text-muted-foreground">Pending</span>
                )}
              </TimelineTitle>
            </TimelineHeader>
          </TimelineItem>
        ))}
      </Timeline>
    </DispatchFrame>
  );
}

type DetailProps = {
  stay: Stay;
  rows: Stay[];
  day: string;
  anchor: HTMLElement | null;
  close: () => void;
  commit: (next: Stay[], message: string) => void;
};

export function StayConfirmation({
  stay,
  rows,
  day,
  anchor,
  close,
  commit,
  action,
}: DetailProps & { action: Action }) {
  const [marked, setMarked] = useState(false);
  const [error, setError] = useState("");
  const checkIn = action === "Check In";
  const credit = action === "Check Out" ? Math.max(0, stay.paid - bill({ ...stay, end: day })) : 0;
  return (
    <DashboardDialog
      title={checkIn ? "Registration Card" : action + "?"}
      description={
        checkIn ? "Read it back, then take the signature." : stay.name + " · Room " + stay.room
      }
      returnTo={anchor}
      onClose={close}
    >
      {checkIn ? (
        <div className="grid min-w-0 gap-3 text-sm">
          <DispatchFrame title="Guest">
            <div className="mb-3 flex items-center gap-2.5">
              <GuestMark stay={stay} />
              <div className="min-w-0 wrap-anywhere">
                <span className="font-medium">{stay.name}</span>
                {stay.vip && (
                  <Badge size="sm" variant="secondary" className="ms-2">
                    VIP
                  </Badge>
                )}
                <p className="text-xs text-muted-foreground">{stay.country}</p>
              </div>
            </div>
            <Details
              pairs={[
                ["Room", roomName(stay)],
                [
                  "Stay",
                  dayText(stay.start, "d MMM") +
                    " to " +
                    dayText(stay.end, "d MMM") +
                    ", " +
                    nightsText(nights(stay)),
                ],
                ["Guests", party(stay)],
                ["Folio to date", euros(bill(stay))],
              ]}
            />
          </DispatchFrame>
          <DispatchFrame title="Signature">
            <SignaturePad onValueChange={(strokes) => setMarked(strokes.length > 0)}>
              <SignaturePadArea className="h-36">
                <SignaturePadGuide />
                <SignaturePadPlaceholder />
                <SignaturePadControls>
                  <SignaturePadUndo size="icon-xs" />
                  <SignaturePadClear size="icon-xs" />
                </SignaturePadControls>
              </SignaturePadArea>
            </SignaturePad>
            <p className="mt-2 text-xs text-muted-foreground">
              Draw a test mark only. The preview discards it when this card closes.
            </p>
          </DispatchFrame>
        </div>
      ) : (
        <p className="text-sm wrap-anywhere">
          {action === "Settle folio"
            ? "Adjust the sample payment by " + euros(balance(stay)) + ". No money moves."
            : action === "Check Out"
              ? "End this stay on " +
                dayText(day) +
                ". " +
                (credit ? "This adjusts the sample credit by " + euros(credit) + "." : "")
              : action === "No Show"
                ? "The prepaid nights remain on hold until you release or restore the stay."
                : action === "Restore Stay"
                  ? "Return this stay to confirmed status."
                  : "Free the room for " +
                    nightsText(nights(stay)) +
                    " from " +
                    dayText(stay.start) +
                    "."}
        </p>
      )}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button
          disabled={checkIn && !marked}
          variant={action === "Cancel Stay" ? "destructive" : "default"}
          onClick={() => {
            const result = changeStatus(rows, stay, action, day, marked);
            if (result.error) {
              setError(result.error);
              return;
            }
            commit(result.rows, action + " · " + stay.name + " · " + stay.room);
          }}
        >
          {checkIn && <KeyRound />}
          {action}
        </Button>
      </div>
    </DashboardDialog>
  );
}

export function StaySheet(props: DetailProps & { edit: () => void }) {
  const { stay, rows, day, anchor, close, edit } = props;
  const [tab, setTab] = useState("Overview");
  const [pending, setPending] = useState<{ action: Action; anchor: HTMLElement | null } | null>(
    null,
  );
  const block = stay.status === "Maintenance block";
  const arriving = stay.status === "Confirmed" && day === stay.start;
  const leaving = stay.status === "Checked in" && day > stay.start && day <= stay.end;
  const confirm: Confirm = (action, anchor) => setPending({ action, anchor });
  const tabs = block
    ? ["Overview", "Timeline"]
    : ["Overview", { name: "Folio", count: stay.parking ? 2 : 1 }, "Timeline"];
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <SheetContent
        className="reui-reference gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-sm"
        onCloseAutoFocus={(event) => {
          if (anchor?.isConnected) {
            event.preventDefault();
            anchor.focus();
          }
        }}
      >
        <SheetHeader className="gap-3 border-b px-4 pb-3">
          <div className="flex items-center justify-between pe-10">
            <Badge variant="outline">{stay.id}</Badge>
            <MetricMenu
              label="Stay actions"
              triggerIcon={Ellipsis}
              items={[
                { name: "Copy reference", run: () => void copyLedgerId(stay.id) },
                ...(arriving
                  ? [
                      {
                        name: "No Show",
                        dialog: true,
                        run: (el: HTMLElement | null) => confirm("No Show", el),
                      },
                    ]
                  : []),
                ...(!block ? [{ name: "View Folio", run: () => setTab("Folio") }] : []),
              ]}
            />
          </div>
          <div className="flex items-start gap-3">
            <GuestMark stay={stay} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <SheetTitle className="min-w-0 text-lg wrap-anywhere">{stay.name}</SheetTitle>
                {stay.vip && (
                  <Badge variant="secondary" size="sm">
                    VIP
                  </Badge>
                )}
                <DotBadge
                  tone={
                    stay.status === "Confirmed"
                      ? "violet"
                      : stay.status === "Checked in"
                        ? "good"
                        : "muted"
                  }
                >
                  {stay.status}
                </DotBadge>
              </div>
              <SheetDescription>
                Room {roomName(stay)}, {nightsText(nights(stay))}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <GridTabs label="Stay" items={tabs} value={tab} onChange={setTab}>
            <div className="grid min-w-0 gap-4 p-4">
              {tab === "Overview" ? (
                <StayOverview stay={stay} rows={rows} />
              ) : tab === "Timeline" ? (
                <Lifecycle stay={stay} />
              ) : (
                <Folio stay={stay} confirm={confirm} />
              )}
            </div>
          </GridTabs>
        </div>
        <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t p-3">
          {(stay.status === "Confirmed" || stay.status === "No show") && (
            <Button
              size="sm"
              variant="outline"
              className="me-auto"
              onClick={(e) => confirm("Cancel Stay", e.currentTarget)}
            >
              <CalendarX2 />
              Cancel Stay
            </Button>
          )}
          {(block || stay.status === "Confirmed" || stay.status === "Checked in") && (
            <Button size="sm" variant="outline" onClick={edit}>
              <Pencil />
              Edit
            </Button>
          )}
          {arriving && (
            <Button size="sm" onClick={(e) => confirm("Check In", e.currentTarget)}>
              <KeyRound />
              Check In
            </Button>
          )}
          {leaving && (
            <Button size="sm" onClick={(e) => confirm("Check Out", e.currentTarget)}>
              <LogOut />
              Check Out
            </Button>
          )}
          {stay.status === "No show" && (
            <Button size="sm" onClick={(e) => confirm("Restore Stay", e.currentTarget)}>
              Restore Stay
            </Button>
          )}
          {block && (
            <Button size="sm" onClick={(e) => confirm("Release Room", e.currentTarget)}>
              Release Room
            </Button>
          )}
        </SheetFooter>
        {pending && <StayConfirmation {...props} {...pending} close={() => setPending(null)} />}
      </SheetContent>
    </Sheet>
  );
}
