import { useState } from "react";
import { Check, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { FileWithPreview } from "@/hooks/use-file-upload";
import { Choice, Section } from "./wizard-product-fields";
import {
  firstVariant,
  sku,
  variantError,
  variantImage,
  type Variant,
  type ProductProps,
} from "./wizard-product-model";

type MatrixProps = ProductProps & { files: FileWithPreview[] };

function ImagePicker({
  files,
  current,
  label,
  choose,
}: {
  files: FileWithPreview[];
  current?: string;
  label: string;
  choose: (id?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = files.find((image) => image.id === current);
  function change(id?: string) {
    choose(id);
    setOpen(false);
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={"Change image for " + label}
          disabled={!files.length}
        >
          {selected ? (
            <img
              className="size-full rounded-md object-cover"
              src={selected.preview}
              alt={selected.file.name}
            />
          ) : (
            <ImageIcon />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="grid max-h-[70svh] w-64 grid-cols-1 gap-1 overflow-y-auto p-2">
        {files.map((image) => (
          <Button
            type="button"
            key={image.id}
            variant="ghost"
            className="min-w-0 justify-start"
            onClick={() => change(image.id)}
          >
            <img alt="" src={image.preview} className="size-6 rounded object-cover" />
            <span className="truncate">{image.file.name}</span>
            {selected === image && <Check />}
          </Button>
        ))}
        <Button type="button" size="sm" variant="outline" onClick={() => change()}>
          Use image rule
        </Button>
      </PopoverContent>
    </Popover>
  );
}

const fields = [
  ["sku", "SKU"],
  ["barcode", "Barcode"],
  ["stock", "Stock"],
  ["price", "Price"],
] as const;
let counter = 0;
export function Variants({ product, files, update }: MatrixProps) {
  const [draft, setDraft] = useState<Variant>();
  const [error, setError] = useState("");
  const images = files.map((image) => image.id);
  const rows = product.variants;
  const partial = product.policy === "Allow partial options";
  const imageOf = (row: Variant) => variantImage(product, row, images);

  function change(row: Variant, patch: Partial<Variant>) {
    if (draft === row) {
      setDraft({ ...row, ...patch });
      setError("");
    } else {
      update({ variants: rows.map((item) => (item.id === row.id ? { ...item, ...patch } : item)) });
    }
  }

  function cells(row: Variant, index?: number) {
    const suffix = index === undefined ? "" : " row " + (index + 1);
    const values = [
      ...product.options.map((group) => {
        const items = partial ? [{ id: "any", label: "Any" }, ...group.values] : group.values;
        return {
          key: group.id,
          label: group.name,
          control: (
            <Choice
              label={group.name + suffix}
              value={row.choices[group.id] || (partial ? "any" : "")}
              items={items}
              onChange={(value) =>
                change(row, {
                  choices: { ...row.choices, [group.id]: value === "any" ? "" : value },
                })
              }
            />
          ),
        };
      }),
      ...fields.map(([key, label]) => ({
        key,
        label,
        control: (
          <Input
            aria-label={label + suffix}
            inputMode={key === "stock" ? "numeric" : key === "price" ? "decimal" : undefined}
            disabled={key === "stock" && !product.track}
            value={
              key === "sku"
                ? sku(product, row)
                : key === "price"
                  ? (row.price ?? product.price)
                  : row[key]
            }
            onChange={(event) => change(row, { [key]: event.target.value })}
          />
        ),
      })),
    ];
    return values.map(({ key, label, control }) =>
      index === undefined ? (
        <Field key={key} className="min-w-0">
          <FieldLabel>{label}</FieldLabel>
          {control}
        </Field>
      ) : (
        <TableCell
          key={key}
          className={
            "p-2 " + (key === "sku" ? "min-w-48" : key === "barcode" ? "min-w-40" : "min-w-28")
          }
        >
          {control}
        </TableCell>
      ),
    );
  }

  function add() {
    if (!draft) return;
    const message = variantError(product, draft);
    if (message) return setError(message);
    update({ variants: [...rows, draft] });
    setDraft(undefined);
  }
  const addVariant = (
    <Dialog
      open={!!draft}
      onOpenChange={(open) => {
        setDraft(open ? firstVariant(product, "new-" + ++counter) : undefined);
        setError("");
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" type="button">
          <Plus />
          Add Variant
        </Button>
      </DialogTrigger>
      {draft && (
        <DialogContent className="max-h-[90svh] grid-cols-1 overflow-y-auto sm:max-w-[38rem]">
          <DialogHeader>
            <DialogTitle>Add Variant</DialogTitle>
            <DialogDescription>
              Create one SKU using the product’s current options.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2"
          >
            {cells(draft)}
            {files.length > 0 && (
              <Field className="min-w-0">
                <FieldLabel>Image</FieldLabel>
                <Choice
                  label="Image"
                  value={imageOf(draft)}
                  items={files.map((image) => ({ id: image.id, label: image.file.name }))}
                  onChange={(image) => change(draft, { image })}
                />
              </Field>
            )}
            <FieldError className="col-span-full">{error}</FieldError>
            <DialogFooter className="col-span-full">
              <Button type="button" variant="ghost" onClick={() => setDraft(undefined)}>
                Cancel
              </Button>
              <Button type="submit">Add Variant</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );

  return (
    <>
      <Section title="Variant Matrix" action={addVariant}>
        <div className="min-w-0 overflow-hidden rounded-lg border">
          <Table aria-label="Product variants">
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>Image</TableHead>
                {product.options.map((group) => (
                  <TableHead key={group.id}>{group.name}</TableHead>
                ))}
                {fields.map(([key, label]) => (
                  <TableHead key={key}>{label}</TableHead>
                ))}
                <TableHead>
                  <span className="sr-only">Remove</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => {
                const code = sku(product, row) || "row " + (index + 1);
                return (
                  <TableRow key={row.id}>
                    <TableCell className="p-2">
                      <ImagePicker
                        files={files}
                        current={imageOf(row)}
                        label={code}
                        choose={(image) => change(row, { image })}
                      />
                    </TableCell>
                    {cells(row, index)}
                    <TableCell className="p-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={"Delete " + code}
                        onClick={() => update({ variants: rows.filter((item) => item !== row) })}
                      >
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!rows.length && (
                <TableRow>
                  <TableCell colSpan={product.options.length + 6}>
                    Add a variant to begin.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Section>
      <Separator />
      <Section title="Catalog Packet">
        <dl className="divide-y rounded-lg border">
          {[
            ["Product", product.name],
            ["Media", files.length + " images"],
            [
              "Options",
              product.options.length +
                " groups, " +
                product.options.reduce((n, g) => n + g.values.length, 0) +
                " values",
            ],
            ["Variants", rows.length + " mapped rows"],
            [
              "Pricing",
              rows.filter((row) => (row.price ?? product.price).trim()).length + " mappings",
            ],
          ].map(([name, value]) => (
            <div className="grid grid-cols-[minmax(5rem,1fr)_3fr] gap-2 px-4 py-3" key={name}>
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="font-medium [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}
