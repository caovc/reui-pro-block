import { useCallback, useRef, useState } from "react";
import { Plus } from "lucide-react";
import RetailPnlOutlook from "@/blocks/data/grid-advanced-retail-pnl-outlook";
import { Button } from "@/components/ui/button";
import { MerchantToolbarAction } from "./merchant-toolbar-action";
import { MerchantSalesMarginAddLine } from "./merchant-sales-margin-dialog";
import { useMerchantSalesMarginModel } from "./merchant-sales-margin-model";
import "./merchant-sales-margin.css";

const sectionLabels = { revenue: "Net Sales", fulfilment: "Distribution" };
export function MerchantSalesMargin() {
  const model = useMerchantSalesMarginModel();
  const [addOpen, setAddOpen] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useCallback(() => addButton.current, []);
  return (
    <section aria-label="Sales & Margin" className="merchant-sales-margin">
      <h1 className="sr-only">Sales &amp; Margin</h1>
      <MerchantToolbarAction>
        <Button ref={addButton} onClick={() => setAddOpen(true)}>
          <Plus aria-hidden />
          Add Line
        </Button>
      </MerchantToolbarAction>
      <RetailPnlOutlook
        book={model.book}
        onBookAction={model.dispatch}
        title="Sales & Margin Outlook"
        description={
          <p>
            FY 2026, $ thousands{" "}
            <span className="merchant-sales-margin-cutoff">Closed through September</span>
          </p>
        }
        sectionLabels={sectionLabels}
        addLine={{ open: addOpen, onOpenChange: setAddOpen, returnFocus }}
        addLineDialog={MerchantSalesMarginAddLine}
      />
    </section>
  );
}
