import { lazy, Suspense, useRef, useState } from "react";
import { Download, FileCheck2, Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { downloadFile } from "@/lib/download";
import { MerchantToolbarAction } from "./merchant-toolbar-action";
import { readMerchantStorePnl, readMerchantStoreReview } from "./merchant-stores-model";
import { useMerchantStoresModel } from "./merchant-stores-state";

const Performance = lazy(() => import("@/blocks/data/grid-advanced-sales-target"));
const StorePnl = lazy(() =>
  import("@/blocks/data/grid-advanced").then((module) => ({ default: module.StorePnl })),
);

export function MerchantStores({ path, chain }: { path: string; chain: string }) {
  const stores = useMerchantStoresModel(chain);
  const pnl = path.endsWith("/pnl");
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const report = pnl
    ? readMerchantStorePnl(stores.pnl)
    : readMerchantStoreReview(stores.performance.stores, stores.month);
  const saved = pnl ? stores.signOff : stores.review;
  const changed = saved && saved.sourceSignature !== report.sourceSignature;
  const action = pnl ? "Sign Off P&L" : "Submit Review";
  const title = pnl ? "Sign Off LTM P&L?" : "Submit Store Review?";

  function approve() {
    const result = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      summary: report.summary,
      sourceSignature: report.sourceSignature,
    };
    if (pnl) stores.setSignOff(result);
    else stores.setReview(result);
    setOpen(false);
  }

  return (
    <section data-merchant-stores={pnl ? "pnl" : "performance"}>
      <MerchantToolbarAction>
        <Button ref={opener} size="sm" onClick={() => setOpen(true)}>
          {pnl ? <FileCheck2 /> : <Send />}
          {action}
        </Button>
      </MerchantToolbarAction>
      {saved && (
        <Alert
          role="status"
          aria-label={pnl ? "Saved P&L sign-off" : "Saved store review"}
          className="mb-4"
        >
          <AlertDescription>
            <strong>{pnl ? "P&L signed off locally." : "Store review submitted locally."}</strong>{" "}
            {saved.summary}
            <span className="block text-xs text-muted-foreground">
              {stores.chain} · Saved {new Date(saved.createdAt).toLocaleString("en-US")}
              {changed ? " · Current records have changed since this snapshot." : ""}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() =>
                downloadFile(
                  pnl ? "merchant-store-pnl-signoff.json" : "merchant-store-review.json",
                  JSON.stringify(
                    {
                      chain: stores.chain,
                      id: saved.id,
                      createdAt: saved.createdAt,
                      summary: saved.summary,
                      records: JSON.parse(saved.sourceSignature),
                    },
                    null,
                    2,
                  ),
                  "application/json",
                )
              }
            >
              <Download /> Download snapshot
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        {pnl ? (
          <StorePnl stores={stores.pnl} onStoresChange={stores.setPnl} merchant />
        ) : (
          <Performance
            book={stores.performance}
            onBookChange={stores.setPerformance}
            month={stores.month}
            onMonthChange={stores.setMonth}
          />
        )}
      </Suspense>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>
              {report.summary} Save a local approval snapshot for {stores.chain}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!pnl && (
            <p className="text-xs text-muted-foreground">
              Close means at least 95% and below 100% of target. Stores with no target are reported
              separately.
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={approve}>
              {pnl ? "Sign Off" : "Submit Review"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
