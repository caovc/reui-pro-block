import { useRef, useState, type ComponentType } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BlockProps, BlockMeta } from "@/data/types";
import { specializedFormPanel } from "./form-panel";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import AuditEvent from "./technical-audit";
import CronPanel from "./technical-cron";
import DataPanel from "./technical-data";
import DeployPanel from "./technical-deploy";
import FirewallPanel from "./technical-firewall";
import SloPanel from "./technical-slo";
import ProjectPanel from "./sheet-project";
import HelpPanel from "./sheet-help";
import ChatPanel from "./sheet-chat";
import CommentsPanel from "./sheet-comments";
import ViewPanel from "./sheet-view";
import NotificationsPanel from "./sheet-notifications";
import RelayPanel from "./sheet-relay";
import TicketPanel from "./sheet-ticket";
import MetricPanel from "./sheet-metric";

const sizes = {
  compact: "data-[side=right]:sm:max-w-[26rem]",
  feed: "data-[side=right]:sm:max-w-[28rem]",
  chat: "data-[side=right]:sm:max-w-[32rem]",
  standard: "data-[side=right]:sm:max-w-[35rem]",
  wide: "data-[side=right]:sm:max-w-[40rem]",
} as const;

function InsetSheet({
  block,
  Panel,
  width = "standard",
  padded = true,
}: BlockProps & {
  Panel: ComponentType<{
    block: BlockMeta;
    surface?: HTMLDivElement | null;
    onClose: () => void;
    onSaved: (message: string) => void;
  }>;
  width?: keyof typeof sizes;
  padded?: boolean;
}) {
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(true);
  const [receipt, setReceipt] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="reui-reference grid min-h-svh place-items-center p-4">
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (next) setReceipt("");
          setOpen(next);
        }}
      >
        <div className="grid min-w-0 justify-items-center gap-3">
          <SheetTrigger asChild>
            <Button ref={trigger} variant="outline" type="button">
              Open {block.name}
              <ChevronRight />
            </Button>
          </SheetTrigger>
          {receipt && (
            <p role="status" className="text-center text-sm wrap-anywhere">
              {receipt}
            </p>
          )}
        </div>
        <SheetContent
          ref={setSurface}
          onEscapeKeyDown={(event) => {
            if (surface?.querySelector('[data-slot="combobox-content"][data-open]'))
              event.preventDefault();
          }}
          className={`reui-reference gap-0 overflow-hidden rounded-xl border bg-background p-0
            data-[side=right]:inset-y-2 data-[side=right]:right-2
            data-[side=right]:h-[calc(100dvh-1rem)] data-[side=right]:w-[calc(100vw-1rem)]
            data-[side=right]:sm:inset-y-4 data-[side=right]:sm:right-4
            data-[side=right]:sm:h-[calc(100dvh-2rem)] data-[side=right]:sm:w-[calc(100vw-2rem)]
            ${sizes[width]}`}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          <SheetHeader className="shrink-0 border-b py-3.5 pr-12 sm:pl-5">
            <SheetTitle className="text-base font-semibold">{block.name}</SheetTitle>
            <SheetDescription className="sr-only">{block.description}</SheetDescription>
          </SheetHeader>
          <div
            className={
              padded
                ? "min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain scroll-pb-24 px-4 pt-4 after:block after:h-4 sm:px-5 sm:pt-5 sm:after:h-5"
                : "flex min-h-0 min-w-0 flex-1 flex-col"
            }
          >
            <Panel
              surface={surface}
              block={block}
              onClose={() => setOpen(false)}
              onSaved={(message) => {
                setReceipt(message);
                setOpen(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function SheetBlock({ block }: BlockProps) {
  switch (specializedFormPanel(block)) {
    case "sheet-project":
      return (
        <InsetSheet
          key={block.id}
          block={block}
          Panel={ProjectPanel}
          width="compact"
          padded={false}
        />
      );
    case "sheet-help":
      return (
        <InsetSheet key={block.id} block={block} Panel={HelpPanel} width="compact" padded={false} />
      );
    case "sheet-chat":
      return (
        <InsetSheet key={block.id} block={block} Panel={ChatPanel} width="chat" padded={false} />
      );
    case "sheet-comments":
      return (
        <InsetSheet
          key={block.id}
          block={block}
          Panel={CommentsPanel}
          width="feed"
          padded={false}
        />
      );
    case "sheet-view":
      return (
        <InsetSheet key={block.id} block={block} Panel={ViewPanel} width="compact" padded={false} />
      );
    case "sheet-notifications":
      return (
        <InsetSheet
          key={block.id}
          block={block}
          Panel={NotificationsPanel}
          width="feed"
          padded={false}
        />
      );
    case "sheet-relay":
      return (
        <InsetSheet
          key={block.id}
          block={block}
          Panel={RelayPanel}
          width="compact"
          padded={false}
        />
      );
    case "sheet-ticket":
      return (
        <InsetSheet
          key={block.id}
          block={block}
          Panel={TicketPanel}
          width="compact"
          padded={false}
        />
      );
    case "sheet-metric":
      return (
        <InsetSheet
          key={block.id}
          block={block}
          Panel={MetricPanel}
          width="compact"
          padded={false}
        />
      );
    case "technical-cron":
      return <InsetSheet key={block.id} block={block} Panel={CronPanel} />;
    case "technical-audit":
      return <InsetSheet block={block} Panel={AuditEvent} />;
    case "technical-deploy":
      return <InsetSheet key={block.id} block={block} Panel={DeployPanel} width="wide" />;
    case "technical-firewall":
      return <InsetSheet key={block.id} block={block} Panel={FirewallPanel} />;
    case "technical-slo":
      return <InsetSheet key={block.id} block={block} Panel={SloPanel} width="wide" />;
    case "technical-data":
      return <InsetSheet key={block.id} block={block} Panel={DataPanel} width="wide" />;
    default:
      throw new Error(`No sheet registered for ${block.id}`);
  }
}
