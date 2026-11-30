import { ClipboardCheck } from "lucide-react";
import {
  forecastMetrics,
  type ForecastState,
} from "@/blocks/data/grid-advanced-category-forecast-model";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { MerchantToolbarAction } from "./merchant-toolbar-action";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function MerchantForecastReview({
  plan,
  submitted,
  onSubmit,
}: {
  plan: ForecastState;
  submitted: boolean;
  onSubmit: () => void;
}) {
  const { forecastCents, attainment } = forecastMetrics(plan.lines, plan.growthBasisPoints);
  const coverage = attainment === null ? "no annual plan set" : `${attainment.toFixed(1)}% of plan`;
  const action = submitted ? "Forecast submitted" : "Submit Forecast";
  return (
    <MerchantToolbarAction>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="sm" variant={submitted ? "outline" : "default"} aria-label={action}>
            <ClipboardCheck />
            <span className="hidden sm:inline">{action}</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {submitted ? "Submitted FY26 forecast" : "Submit FY26 Forecast?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Actuals through September and the October to December forecast give an outlook of{" "}
              {money.format(forecastCents / 100)} across {plan.lines.length} lines, with {coverage}.
              {submitted && " This forecast has been recorded in the current workspace."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{submitted ? "Close" : "Cancel"}</AlertDialogCancel>
            {!submitted && (
              <AlertDialogAction onClick={onSubmit}>Submit Forecast</AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MerchantToolbarAction>
  );
}
