import { useState } from "react";
import { RefreshCw, Pause, Play, Table2, Ellipsis, AlertTriangle } from "lucide-react";
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { type BlockMeta } from "@/data/types";
import {
  syncStrataSources,
  setStrataSourceEnabled,
} from "@/templates/workflow/strata-sources-model";
import {
  type Connection,
  type Dataset,
  type Connections,
  changeDataset,
  createConnections,
  editConnection,
  duplicateConnection,
  removeConnection,
} from "./technical-data-model";
import { CopyValue, RecordNavigator } from "./technical-inspector";
import { SourceHeader } from "./technical-data-fields";
import {
  type DatasetUpdate,
  type UpdateTable,
  DatasetPreview,
  DatasetLinks,
} from "./technical-data-datasets";
import { Overview } from "./technical-data-overview";
import { ConnectionSettings } from "./technical-data-configuration";
import { NewConnection } from "./technical-data-create";

type EditSource = (update: (source: Connection) => Connection) => void;
type Change = { dataset: Dataset; previous: DatasetUpdate; message: string };

function ConnectionDetail({
  ledger,
  source,
  standalone,
  edit,
  sync,
  toggle,
  duplicate,
  remove,
}: {
  ledger: Connections;
  source: Connection;
  standalone: boolean;
  edit: EditSource;
  sync: () => void;
  toggle: () => void;
  duplicate: () => void;
  remove: () => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [dialog, setDialog] = useState<"rotate" | "delete" | null>(null);
  const [refreshed, setRefreshed] = useState(false);
  const [message, setMessage] = useState("");
  const [undo, setUndo] = useState<Change | null>(null);
  const [selected, setSelected] = useState(() => {
    const charges = standalone && source.datasets.find((table) => table.name === "charges");
    return charges ? charges.id : source.datasets[0].id;
  });
  const update: UpdateTable = (dataset, change) => {
    edit((current) => changeDataset(current, dataset.id, change));
    const previous =
      "linked" in change
        ? { linked: dataset.state !== "unlinked" }
        : { accepted: !!dataset.accepted };
    const verb = "linked" in change ? (change.linked ? "Linked" : "Unlinked") : "Updated";
    setUndo({ dataset, previous, message: `${verb} ${dataset.name}` });
  };
  const notice = undo && (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="min-w-0 wrap-anywhere">{undo.message}</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          edit((current) => changeDataset(current, undo.dataset.id, undo.previous));
          setUndo(null);
        }}
      >
        Undo
      </Button>
    </div>
  );
  const preview = (
    <DatasetPreview
      source={source}
      selected={selected}
      select={(id) => {
        setSelected(id);
        setUndo(null);
      }}
      update={update}
    />
  );
  if (standalone) {
    return (
      <>
        {notice}
        {preview}
      </>
    );
  }
  const refresh = () => {
    setTab("Datasets");
    setRefreshed(true);
  };
  const needsRotation = source.connectorHealth === "Failing" || source.tokenExpiring;
  const canSync =
    source.syncEnabled && source.datasets.some((dataset) => dataset.state !== "unlinked");
  const deleting = dialog === "delete";
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canSync}
          onClick={() => {
            sync();
            setMessage(
              source.connectorHealth === "Failing"
                ? "Sync failed. Check the saved credential."
                : "Sync complete",
            );
          }}
        >
          <RefreshCw /> Sync Now
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            toggle();
            setMessage("");
          }}
        >
          {source.syncEnabled ? (
            <>
              <Pause /> Pause
            </>
          ) : (
            <>
              <Play /> Resume
            </>
          )}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setTab("Preview")}>
          <Table2 /> Preview
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="More connection actions"
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setDialog("rotate")}>
              Rotate Credential
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={refresh}>Refresh Schema</DropdownMenuItem>
            <DropdownMenuItem onSelect={duplicate}>Duplicate</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
              Delete Connection
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {message && (
        <p role="status" className="text-xs text-muted-foreground">
          {message}
        </p>
      )}
      {needsRotation && (
        <Alert variant={source.tokenExpiring ? "warning" : "destructive"}>
          <AlertTriangle />
          <AlertTitle>
            {source.tokenExpiring ? "Token expires soon" : "Credential rejected"}
          </AlertTitle>
          <AlertDescription>Rotate the demo credential to restore access.</AlertDescription>
          <AlertAction>
            <Button type="button" size="sm" variant="outline" onClick={() => setDialog("rotate")}>
              Rotate Credential
            </Button>
          </AlertAction>
        </Alert>
      )}
      <Tabs className="min-w-0 gap-4" value={tab} onValueChange={(value) => setTab(String(value))}>
        <div className="min-w-0 overflow-x-auto border-b">
          <TabsList
            aria-label="Connection details"
            variant="line"
            className="min-w-full max-sm:gap-0 max-sm:px-0"
          >
            {["Overview", "Datasets", "Preview", "Settings"].map((name) => (
              <TabsTrigger
                value={name}
                key={name}
                aria-label={name}
                className="px-1 text-xs sm:px-2 sm:text-sm"
              >
                {name}
                {name === "Datasets" && (
                  <Badge size="sm" variant="outline" className="max-sm:hidden">
                    {source.datasets.length}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {(tab === "Datasets" || tab === "Preview") && notice}
        <TabsContent value="Overview">
          <Overview
            source={source}
            ledger={ledger}
            rotate={() => setDialog("rotate")}
            showDatasets={() => setTab("Datasets")}
          />
        </TabsContent>
        <TabsContent value="Datasets">
          <DatasetLinks
            source={source}
            update={update}
            refreshed={refreshed}
            refresh={refresh}
            preview={(id) => {
              setSelected(id);
              setTab("Preview");
            }}
          />
        </TabsContent>
        <TabsContent value="Preview">{preview}</TabsContent>
        <TabsContent value="Settings">
          <ConnectionSettings
            source={source}
            sources={ledger.sources}
            save={(draft) => edit((item) => ({ ...item, ...draft }))}
          />
        </TabsContent>
      </Tabs>
      <Dialog
        open={!!dialog}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{deleting ? "Delete Connection" : "Rotate credential"}</DialogTitle>
            <DialogDescription className="wrap-anywhere">
              {deleting
                ? `Remove ${source.name} and its local run history?`
                : `Replace the demo credential for ${source.name} with a new local sample?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={deleting ? "destructive" : "default"}
              onClick={() => {
                if (deleting) {
                  remove();
                } else {
                  edit((item) => ({
                    ...item,
                    rotation: (item.rotation ?? 0) + 1,
                    tokenExpiring: false,
                    connectorHealth:
                      item.connectorHealth === "Failing" ? "Healthy" : item.connectorHealth,
                  }));
                  setMessage("Demo credential rotated");
                }
                setDialog(null);
              }}
            >
              {deleting ? "Delete Connection" : "Rotate credential"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function TechnicalData({
  block,
  onClose,
}: {
  block: BlockMeta;
  onClose: () => void;
}) {
  const [ledger, setLedger] = useState(createConnections);
  const standalone = block.id === "sheet-24";
  const [index, setIndex] = useState(() =>
    ledger.sources.findIndex((item) => item.id === (standalone ? "stripe-live" : "checkout-db")),
  );
  const source = ledger.sources[index];
  if (block.id === "sheet-23") return <NewConnection sources={ledger.sources} close={onClose} />;
  if (!source)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No connections</EmptyTitle>
        </EmptyHeader>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setLedger(createConnections());
            setIndex(1);
          }}
        >
          Restore demo connections
        </Button>
      </Empty>
    );
  const code = source.code ?? source.id;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      {standalone ? (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <code>{code}</code>
          <CopyValue label="Copy connection ID" value={code} />
        </div>
      ) : (
        <RecordNavigator
          kind="connection"
          id={code}
          index={index}
          count={ledger.sources.length}
          onSelect={setIndex}
        />
      )}
      <SourceHeader source={source} />
      <ConnectionDetail
        key={source.id}
        ledger={ledger}
        source={source}
        standalone={standalone}
        edit={(update) => setLedger((current) => editConnection(current, source.id, update))}
        sync={() => setLedger((current) => syncStrataSources(current, [source.id]))}
        toggle={() =>
          setLedger((current) => setStrataSourceEnabled(current, source.id, !source.syncEnabled))
        }
        duplicate={() => {
          setLedger((current) => duplicateConnection(current, source));
          setIndex(ledger.sources.length);
        }}
        remove={() => {
          setLedger((current) => removeConnection(current, source.id));
          setIndex(Math.max(0, Math.min(index, ledger.sources.length - 2)));
        }}
      />
    </div>
  );
}
