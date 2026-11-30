import { useId, useState, type FormEvent } from "react";
import { PnlConfidenceCell } from "@/blocks/data/grid-advanced-retail-pnl-outlook-cells";
import {
  pnlMonths,
  pnlSections,
  type PnlConfidence,
  type PnlLine,
  type PnlSectionId,
} from "@/blocks/data/grid-advanced-retail-pnl-outlook-data";
import { parsePnlAmount } from "@/blocks/data/grid-advanced-retail-pnl-outlook-model";
import type { RetailPnlAddLineControl } from "@/blocks/data/grid-advanced-retail-pnl-outlook";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const sectionLabels: Partial<Record<PnlSectionId, string>> = {
  revenue: "Net Sales",
  fulfilment: "Distribution",
};
function SalesMarginLineForm({
  section,
  onAdd,
  onOpenChange,
  lines,
}: Pick<RetailPnlAddLineControl, "onAdd" | "onOpenChange"> & {
  section: PnlSectionId;
  lines: PnlLine[];
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [selectedSection, setSection] = useState(section);
  const [owner, setOwner] = useState(pnlSections.find((item) => item.id === section)!.owner);
  const [deduction, setDeduction] = useState(false);
  const [confidence, setConfidence] = useState<PnlConfidence>("medium");
  const [forecast, setForecast] = useState<Record<number, string>>({ 9: "0", 10: "0", 11: "0" });
  const [error, setError] = useState("");
  const owners = [
    ...new Set([...pnlSections.map((item) => item.owner), ...lines.map((line) => line.owner)]),
  ];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !owner.trim()) return setError("Enter a line name and choose an owner.");
    const values = Object.fromEntries(
      [9, 10, 11].map((month) => [month, parsePnlAmount(forecast[month])]),
    );
    if (Object.values(values).some((value) => value === undefined))
      return setError("Enter a finite amount for October, November and December.");
    const amounts = Object.fromEntries(
      Object.entries(values).map(([month, value]) => [
        month,
        selectedSection === "revenue" && deduction ? -Math.abs(value!) : value!,
      ]),
    );
    onAdd({ name: name.trim(), section: selectedSection, owner, confidence, forecast: amounts });
    onOpenChange(false);
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="merchant-sales-margin-add-body">
        <section>
          <h3>Line</h3>
          <p>Where it sits and who owns it.</p>
        </section>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
            <Input
              id={`${id}-name`}
              value={name}
              placeholder="Seasonal shops"
              maxLength={120}
              onChange={(event) => {
                setError("");
                setName(event.target.value);
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-section`}>Section</FieldLabel>
            <Select
              value={selectedSection}
              onValueChange={(value) => {
                const next = pnlSections.find((item) => item.id === value);
                if (next) {
                  setSection(next.id);
                  setOwner(next.owner);
                }
              }}
            >
              <SelectTrigger id={`${id}-section`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="reui-reference">
                {pnlSections.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {sectionLabels[item.id] ?? item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-owner`}>Owner</FieldLabel>
            <Select value={owner} onValueChange={setOwner}>
              <SelectTrigger id={`${id}-owner`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="reui-reference">
                {owners.map((person) => (
                  <SelectItem key={person} value={person}>
                    {person}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {selectedSection === "revenue" && (
            <Field orientation="horizontal">
              <Switch id={`${id}-deduction`} checked={deduction} onCheckedChange={setDeduction} />
              <FieldLabel htmlFor={`${id}-deduction`}>
                Comes off revenue, like promotions or returns
              </FieldLabel>
            </Field>
          )}
        </FieldGroup>
        <section>
          <h3>Plan</h3>
          <p>Added mid year, outside the approved budget.</p>
        </section>
        <dl className="merchant-sales-margin-plan">
          <div>
            <dt>Budget</dt>
            <dd>None</dd>
          </div>
          <div>
            <dt>Closed</dt>
            <dd>None, Jan to Sep</dd>
          </div>
        </dl>
        <section>
          <h3>Forecast</h3>
          <p>The open months, in $ thousands.</p>
        </section>
        <FieldGroup>
          {pnlMonths
            .filter((month) => month.forecast)
            .map((month) => (
              <Field key={month.id}>
                <FieldLabel htmlFor={`${id}-${month.id}`}>{month.name}</FieldLabel>
                <InputGroup>
                  <InputGroupAddon>$</InputGroupAddon>
                  <InputGroupInput
                    id={`${id}-${month.id}`}
                    inputMode="decimal"
                    value={forecast[month.index]}
                    onChange={(event) => {
                      setError("");
                      setForecast((current) => ({ ...current, [month.index]: event.target.value }));
                    }}
                  />
                  <InputGroupAddon align="inline-end">K</InputGroupAddon>
                </InputGroup>
              </Field>
            ))}
          <Field>
            <FieldLabel>Confidence</FieldLabel>
            <PnlConfidenceCell label="Confidence" value={confidence} onChange={setConfidence} />
            <FieldDescription>How sure the owner is of these months.</FieldDescription>
          </Field>
          {error && <FieldError role="alert">{error}</FieldError>}
        </FieldGroup>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button type="submit" disabled={!name.trim()}>
          Add Line
        </Button>
      </DialogFooter>
    </form>
  );
}
export function MerchantSalesMarginAddLine({
  lines,
  ...control
}: RetailPnlAddLineControl & { lines: PnlLine[] }) {
  return (
    <Dialog open={control.open} onOpenChange={control.onOpenChange}>
      <DialogContent
        className="reui-reference merchant-sales-margin-add"
        onCloseAutoFocus={control.onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>Add Line</DialogTitle>
          <DialogDescription>A new line, forecast October to December.</DialogDescription>
        </DialogHeader>
        <SalesMarginLineForm
          key={control.section ?? "revenue"}
          section={control.section ?? "revenue"}
          onAdd={control.onAdd}
          onOpenChange={control.onOpenChange}
          lines={lines}
        />
      </DialogContent>
    </Dialog>
  );
}
