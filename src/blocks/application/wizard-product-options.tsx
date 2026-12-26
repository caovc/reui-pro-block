import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerSwatch,
  ColorPickerTrigger,
} from "@/components/reui/color-picker";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ProductField, Section } from "./wizard-product-fields";
import {
  remapOptions,
  slug,
  optionValue,
  type OptionGroup,
  type OptionValue,
  type ProductProps,
} from "./wizard-product-model";

let nextId = 0;
function itemId() {
  return "option-" + ++nextId;
}

function RemoveOption({ label, remove }: { label: string; remove: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="icon-sm" variant="ghost" aria-label={"Delete " + label} type="button">
          <Trash2 className="size-3.5" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-all">Delete {label}?</AlertDialogTitle>
          <AlertDialogDescription>
            Existing SKUs will be kept. Review their option combinations before creating this
            product.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function OptionValues({
  group,
  edit,
}: {
  group: OptionGroup;
  edit: (values: OptionValue[]) => void;
}) {
  const grid =
    "grid grid-cols-1 items-center gap-3 px-3 py-3 " +
    (group.swatches
      ? "sm:grid-cols-[4rem_1fr_1fr_1.3fr_2rem]"
      : "sm:grid-cols-[1fr_1fr_1.3fr_2rem]");
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <div className="divide-y rounded-lg border">
        <div aria-hidden className={grid + " bg-muted/40 text-muted-foreground max-sm:hidden"}>
          {group.swatches && <span>Swatch</span>}
          <span>Label</span>
          <span>Handle</span>
          <span>Note</span>
          <span className="sr-only">Remove</span>
        </div>
        {group.values.map((value, index) => {
          function patch(change: Partial<OptionValue>) {
            edit(group.values.map((v) => (v === value ? { ...value, ...change } : v)));
          }
          return (
            <div key={value.id} className={grid}>
              {group.swatches && (
                <ColorPicker
                  value={value.color}
                  onValueChange={(color) => {
                    if (color) patch({ color });
                  }}
                >
                  <ColorPickerTrigger
                    type="button"
                    size="icon"
                    aria-label={"Choose swatch " + value.color}
                  >
                    <ColorPickerSwatch className="size-5 rounded-md" />
                  </ColorPickerTrigger>
                  <ColorPickerContent />
                </ColorPicker>
              )}
              {(["label", "handle", "note"] as const).map((key) => (
                <label key={key} className="grid min-w-0 gap-1">
                  <span className="capitalize sm:sr-only">{key}</span>
                  <Input
                    aria-label={group.name + " " + key + " " + (index + 1)}
                    value={value[key]}
                    onChange={(event) => {
                      const text = event.target.value;
                      if (key === "label" && value.handle === slug(value.label))
                        patch({ label: text, handle: slug(text) });
                      else patch({ [key]: text });
                    }}
                  />
                </label>
              ))}
              <RemoveOption
                label={value.label || "value " + (index + 1)}
                remove={() => edit(group.values.filter((v) => v !== value))}
              />
            </div>
          );
        })}
      </div>
      <Button
        className="justify-self-end"
        type="button"
        variant="outline"
        size="sm"
        onClick={() => edit([...group.values, optionValue(itemId())])}
      >
        <Plus />
        Add Value
      </Button>
    </div>
  );
}

export function Options({ product, update }: ProductProps) {
  const groups = product.options;
  const [expanded, expand] = useState(groups[0]?.id ?? "");
  const [draft, setDraft] = useState<OptionGroup>();
  const [initial, setInitial] = useState("");
  const [error, setError] = useState("");
  const adding = !groups.some((group) => group.id === draft?.id);
  function open(group: OptionGroup) {
    setDraft(group);
    setError("");
    setInitial("");
  }
  function apply(options: OptionGroup[]) {
    update(remapOptions(product, options));
  }
  function save() {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return setError("Enter an option name.");
    if (
      groups.some(
        (group) => group.id !== draft.id && group.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return setError("That option already exists.");
    if (adding && !initial.trim()) return setError("Enter the first value.");
    const next = {
      ...draft,
      name,
      values: adding ? [optionValue(itemId(), initial.trim())] : draft.values,
    };
    apply(
      adding ? [...groups, next] : groups.map((group) => (group.id === draft.id ? next : group)),
    );
    expand(next.id);
    setDraft(undefined);
  }
  return (
    <>
      <Section title="Variant Foundation">
        <ProductField
          name="policy"
          label="Variant policy"
          hint="Allow incomplete combinations or require one choice per group."
          items={["Require all options", "Allow partial options"]}
          product={product}
          update={update}
        />
        <ProductField
          name="prefix"
          label="SKU prefix"
          hint="Used for every generated SKU. Manually edited codes stay unchanged."
          product={product}
          update={update}
        />
      </Section>
      <Separator />
      <Section
        title="Option Builder"
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => open({ id: itemId(), name: "", swatches: false, values: [] })}
          >
            <Plus />
            Add Option
          </Button>
        }
      >
        {groups.length ? (
          <Accordion
            type="single"
            collapsible
            value={expanded}
            onValueChange={expand}
            className="min-w-0 rounded-lg border"
          >
            {groups.map((group) => (
              <AccordionItem key={group.id} value={group.id} className="relative min-w-0">
                <AccordionTrigger
                  className="min-w-0 items-center gap-2 px-4 py-3"
                  aria-label={group.name + " Options"}
                >
                  <span className="truncate">{group.name} Options</span>
                  <Badge
                    size="sm"
                    variant="outline"
                    className={group.id === expanded ? "mr-16" : ""}
                  >
                    {group.values.length}
                  </Badge>
                </AccordionTrigger>
                {group.id === expanded && (
                  <div className="absolute right-10 top-2 flex">
                    <Button
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                      aria-label={"Edit " + group.name}
                      onClick={() => open(group)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <RemoveOption
                      label={group.name}
                      remove={() => {
                        apply(groups.filter((g) => g !== group));
                        expand("");
                      }}
                    />
                  </div>
                )}
                <AccordionContent className="border-t px-3 pt-4 sm:px-4">
                  <OptionValues
                    group={group}
                    edit={(values) =>
                      apply(groups.map((g) => (g.id === group.id ? { ...g, values } : g)))
                    }
                  />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <p className="text-muted-foreground">No options. This product can have one SKU.</p>
        )}
      </Section>
      <Dialog
        open={!!draft}
        onOpenChange={(open) => {
          if (!open) setDraft(undefined);
        }}
      >
        {draft && (
          <DialogContent className="max-h-[90svh] grid-cols-1 overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{adding ? "Add Option" : "Edit Option"}</DialogTitle>
              <DialogDescription>
                Define a choice shoppers can make before selecting a SKU.
              </DialogDescription>
            </DialogHeader>
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              <Field>
                <FieldLabel>Option name</FieldLabel>
                <Input
                  aria-label="Option name"
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </Field>
              {adding && (
                <Field>
                  <FieldLabel>First value</FieldLabel>
                  <Input
                    aria-label="First value"
                    value={initial}
                    onChange={(event) => setInitial(event.target.value)}
                  />
                </Field>
              )}
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={draft.swatches}
                  onCheckedChange={(value) => setDraft({ ...draft, swatches: value === true })}
                />
                Show color swatches
              </label>
              <FieldError>{error}</FieldError>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setDraft(undefined)}>
                  Cancel
                </Button>
                <Button type="submit">{adding ? "Add Option" : "Save changes"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
