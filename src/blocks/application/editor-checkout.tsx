// ReUI c-frame-1, c-field-1, c-checkbox-8, c-select-1 and c-input-group-1.
// Use the existing choice, hint and input primitives with a local preview.
import { useId, useRef, useState, type ReactNode } from "react";
import { Box, CheckCircle2, Link, Plus, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
  FrameFooter,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { Choice } from "../data/grid-advanced-shared";
import { Hint } from "./wizard-billing-fields";
import {
  addOns,
  buttonLabels,
  checkoutErrors,
  checkoutSummary,
  handoffs,
  initialCheckout,
  offerTypes,
  optionGroups,
  toggleCheckout,
  type Checkout,
} from "./editor-checkout-model";

function Row({
  title,
  control,
  hint,
  top,
  children,
}: {
  title: string;
  control?: string;
  hint?: string;
  top?: boolean;
  children: ReactNode;
}) {
  return (
    <Field
      className={
        "grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[40%_minmax(0,1fr)] sm:gap-4 " +
        (top ? "items-start" : "sm:items-center")
      }
    >
      <div className="flex min-w-0 items-center gap-2">
        {control ? (
          <FieldLabel htmlFor={control}>{title}</FieldLabel>
        ) : (
          <span className="text-sm font-medium">{title}</span>
        )}
        {hint && <Hint name={title + " details"} detail={hint} />}
      </div>
      <div className="grid min-w-0 gap-2">{children}</div>
    </Field>
  );
}
function Options({
  group,
  draft,
  update,
}: {
  group: (typeof optionGroups)[number];
  draft: Checkout;
  update: (patch: Partial<Checkout>) => void;
}) {
  const id = useId();
  return (
    <Row title={group.title} top>
      <div role="group" aria-label={group.label} className="grid min-w-0 gap-3">
        {group.options.map(([key, label]) => {
          const locked = key === "termsRequired";
          const checked = draft.selected.includes(key);
          return (
            <Field orientation="horizontal" key={key} className="min-w-0 items-start gap-2">
              <Checkbox
                id={id + key}
                aria-label={label}
                className="mt-0.5"
                disabled={locked}
                checked={checked}
                onCheckedChange={() => update({ selected: toggleCheckout(draft.selected, key) })}
              />
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                <FieldLabel
                  htmlFor={id + key}
                  className={
                    "min-w-0 font-normal " +
                    (locked ? "text-muted-foreground/65" : "cursor-pointer")
                  }
                >
                  {label}
                </FieldLabel>
                {locked && (
                  <Hint
                    name={label + " details"}
                    detail="Connect a legal terms page to make acceptance available."
                  />
                )}
                {key === "managedAuthorization" && (
                  <>
                    <Hint
                      name={label + " details"}
                      detail="Preview authorizing payment before capture in hosted checkout."
                    />
                    {checked && (
                      <Badge size="sm" variant="success-light">
                        Live
                      </Badge>
                    )}
                  </>
                )}
              </div>
            </Field>
          );
        })}
      </div>
    </Row>
  );
}

export default function CheckoutEditor({ block }: { block: BlockMeta }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const publish = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState(initialCheckout);
  const [saved, setSaved] = useState<Checkout | null>(null);
  const [published, setPublished] = useState<Checkout | null>(null);
  const [validate, setValidate] = useState(false);
  const [dialog, setDialog] = useState<"extras" | "preview" | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const focus = useRef<HTMLElement | null>(null);
  const errors = checkoutErrors(draft);
  const ready = !errors.offer && !errors.url;
  function update(patch: Partial<Checkout>) {
    setDraft((current) => ({ ...current, ...patch }));
  }
  function preview() {
    setValidate(true);
    if (!ready) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    focus.current = publish.current;
    setDialog("preview");
  }
  const adding = dialog === "extras";
  return (
    <TooltipProvider>
      <section className="reui-reference flex min-h-svh w-full min-w-0 items-center justify-center px-4 py-6 max-[350px]:px-2">
        <form
          className="w-full min-w-0 max-w-2xl"
          ref={form}
          aria-label={block.name + " form"}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            preview();
          }}
        >
          <Frame className="min-w-0">
            <FrameHeader className="items-start gap-1 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid gap-0.5">
                <FrameTitle role="heading" aria-level={1}>
                  Checkout Setup
                </FrameTitle>
                <FrameDescription>Hosted checkout settings.</FrameDescription>
              </div>
              <Badge role="status" variant={ready ? "success" : "warning-light"}>
                {ready && <CheckCircle2 />}
                {draft === published
                  ? "Published locally"
                  : ready
                    ? "Ready to publish"
                    : "Check details"}
              </Badge>
            </FrameHeader>
            <FramePanel className="min-w-0 p-4">
              <FieldGroup className="gap-5">
                <Row
                  title="Offer Type"
                  hint="Choose the type of product or reservation to present at checkout."
                >
                  <Choice
                    label="Offer Type"
                    options={offerTypes}
                    value={draft.offerType}
                    onChange={(offerType) => update({ offerType })}
                    className="w-full"
                  />
                </Row>
                <Row title="Offer" control={id + "offer"} top>
                  <InputGroup>
                    <InputGroupAddon>
                      <Box />
                    </InputGroupAddon>
                    <InputGroupInput
                      id={id + "offer"}
                      required
                      maxLength={100}
                      autoComplete="off"
                      value={draft.offer}
                      aria-invalid={validate && !!errors.offer}
                      onChange={(event) => update({ offer: event.target.value })}
                    />
                  </InputGroup>
                  {validate && errors.offer && <FieldError>{errors.offer}</FieldError>}
                  <Button
                    type="button"
                    ref={add}
                    className="justify-self-start"
                    variant="outline"
                    onClick={() => {
                      focus.current = add.current;
                      setExtras(draft.extras);
                      setDialog("extras");
                    }}
                  >
                    <Plus />
                    Add add-ons
                  </Button>
                  {draft.extras.length > 0 && (
                    <p className="text-xs text-muted-foreground">{draft.extras.join(" · ")}</p>
                  )}
                </Row>
                <Options group={optionGroups[0]} draft={draft} update={update} />
                <Options group={optionGroups[1]} draft={draft} update={update} />
                <Row title="Button Copy">
                  <Choice
                    label="Button Copy"
                    options={buttonLabels}
                    value={draft.copy}
                    onChange={(copy) => update({ copy })}
                    className="w-full"
                  />
                </Row>
                <Row title="Handoff">
                  <Choice
                    label="Handoff"
                    options={handoffs}
                    value={draft.handoff}
                    onChange={(handoff) => update({ handoff })}
                    className="w-full"
                  />
                </Row>
                <Row
                  title="Return URL"
                  control={id + "url"}
                  hint="Use an HTTPS address for the product redirect. The demo never opens it."
                >
                  <InputGroup>
                    <InputGroupAddon>
                      <Link />
                    </InputGroupAddon>
                    <InputGroupInput
                      id={id + "url"}
                      type="url"
                      inputMode="url"
                      maxLength={2048}
                      autoComplete="off"
                      value={draft.url}
                      aria-invalid={validate && !!errors.url}
                      onChange={(event) => update({ url: event.target.value })}
                    />
                  </InputGroup>
                  {validate && errors.url && <FieldError>{errors.url}</FieldError>}
                </Row>
                <Options group={optionGroups[2]} draft={draft} update={update} />
              </FieldGroup>
            </FramePanel>
            <FrameFooter className="flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center">
              {saved && saved !== draft ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setDraft(saved);
                    setValidate(false);
                  }}
                  className="sm:mr-auto"
                >
                  Restore draft
                </Button>
              ) : (
                <span className="text-sm text-muted-foreground sm:mr-auto" aria-live="polite">
                  {saved === draft ? "Draft saved locally." : "Draft stays private."}
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSaved(draft);
                  toast.success("Draft saved in this preview");
                }}
              >
                <Save />
                Save draft
              </Button>
              <Button ref={publish} type="submit">
                <ShieldCheck />
                Publish checkout
              </Button>
            </FrameFooter>
          </Frame>
        </form>
      </section>
      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent
          className="reui-reference max-h-[90svh] overflow-y-auto sm:max-w-md"
          onCloseAutoFocus={(event) => {
            if (focus.current?.isConnected) {
              event.preventDefault();
              focus.current.focus();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{adding ? "Add add-ons" : "Checkout preview"}</DialogTitle>
            <DialogDescription>
              {adding
                ? "Choose optional extras for this offer."
                : "Local simulation only. No payment, invite or redirect will occur."}
            </DialogDescription>
          </DialogHeader>
          {adding ? (
            <FieldGroup>
              {addOns.map((name, index) => (
                <Field orientation="horizontal" key={name}>
                  <Checkbox
                    id={id + "extra" + index}
                    checked={extras.includes(name)}
                    onCheckedChange={() => setExtras(toggleCheckout(extras, name))}
                  />
                  <FieldLabel htmlFor={id + "extra" + index}>{name}</FieldLabel>
                </Field>
              ))}
            </FieldGroup>
          ) : (
            <dl className="grid min-w-0 gap-2">
              {checkoutSummary(draft).map(([label, value]) => (
                <div
                  className="grid min-w-0 gap-2 border-b pb-2 sm:grid-cols-[8rem_minmax(0,1fr)]"
                  key={label}
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 wrap-anywhere sm:text-right">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (adding) update({ extras });
                else {
                  setPublished(draft);
                  toast.success("Checkout published in this preview");
                }
                setDialog(null);
              }}
            >
              {adding ? "Apply add-ons" : "Publish locally"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
