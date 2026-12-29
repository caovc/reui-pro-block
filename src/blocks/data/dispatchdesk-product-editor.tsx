import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Choice } from "./grid-advanced-shared";
import { RecordDetails } from "./ops-record";
import { invoiceMoney } from "./grid-advanced-invoice-manager-model";
import { wishlistArtwork } from "../commerce/wishlist-artwork";
import {
  checkVariant,
  productTotals,
  tones,
  variantDraft,
  variantName,
  type Runner,
  type Variant,
} from "./dispatchdesk-product-model";

export function ProductEditor({
  product,
  onSave,
}: {
  product: Runner;
  onSave: (v: Runner) => void;
}) {
  const [draft, setDraft] = useState(product);
  const [error, setError] = useState("");
  return (
    <form
      className="grid min-w-0 gap-4 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!draft.name.trim() || !draft.description.trim())
          return setError("Enter a product name and description.");
        onSave({ ...draft, name: draft.name.trim(), description: draft.description.trim() });
      }}
    >
      <label className="grid gap-2">
        Product name
        <Input
          maxLength={80}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </label>
      <label className="grid gap-2">
        Description
        <Textarea
          maxLength={280}
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
      </label>
      <label className="flex items-center gap-2">
        <Checkbox
          checked={draft.live}
          onCheckedChange={(v) => setDraft({ ...draft, live: v === true })}
        />
        Live in storefront
      </label>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button type="submit">Save product</Button>
    </form>
  );
}

export function VariantEditor({
  rows,
  index,
  onSave,
}: {
  rows: Variant[];
  index: number;
  onSave: (v: Variant[]) => void;
}) {
  const [draft, setDraft] = useState(() =>
    variantDraft(rows[index] ?? { ...rows[0], size: 45, stock: 0 }),
  );
  const [error, setError] = useState("");
  return (
    <form
      className="grid min-w-0 grid-cols-2 gap-4 text-sm"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const result = checkVariant(rows, index, draft);
        if ("error" in result) return setError(result.error);
        onSave(result.variants);
      }}
    >
      <label className="grid gap-2">
        EU size
        <Input
          type="number"
          min={39}
          max={45}
          value={draft.size}
          onChange={(e) => setDraft({ ...draft, size: e.target.value })}
        />
      </label>
      <div className="grid gap-2">
        Color
        <Choice
          className="w-full"
          label="Color"
          options={Object.keys(tones)}
          value={draft.color}
          onChange={(v) => setDraft({ ...draft, color: v as Variant["color"] })}
        />
      </div>
      <label className="grid gap-2">
        Price (USD)
        <Input
          type="number"
          step=".01"
          min=".01"
          value={draft.price}
          onChange={(e) => setDraft({ ...draft, price: e.target.value })}
        />
      </label>
      <label className="grid gap-2">
        On hand
        <Input
          type="number"
          min={0}
          max={99999}
          value={draft.stock}
          onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
        />
      </label>
      <label className="col-span-2 flex items-center gap-2">
        <Checkbox
          checked={draft.available}
          onCheckedChange={(v) => setDraft({ ...draft, available: v === true })}
        />
        Available for sale
      </label>
      {error && (
        <p role="alert" className="col-span-2 text-destructive">
          {error}
        </p>
      )}
      <Button className="col-span-2" type="submit">
        Save variant
      </Button>
    </form>
  );
}

export function ShopPreview({ product, rows }: { product: Runner; rows: Variant[] }) {
  const { offered } = productTotals(rows);
  const [index, setIndex] = useState(0);
  const selected = offered[index];
  if (!product.live || !selected)
    return (
      <p className="text-sm">
        {product.live ? "No variants are available." : "This product is a draft."}
      </p>
    );
  return (
    <div className="grid min-w-0 gap-3 text-sm">
      <img
        alt={variantName(selected)}
        src={wishlistArtwork("shoe", tones[selected.color])}
        className="h-44 w-full rounded-lg bg-muted object-contain"
      />
      <p className="wrap-anywhere">{product.description}</p>
      <Choice
        label="Size and color"
        options={offered.map(variantName)}
        onChange={(v) => setIndex(offered.findIndex((row) => variantName(row) === v))}
        value={variantName(selected)}
      />
      <RecordDetails
        items={[
          ["Price", invoiceMoney(selected.price, "USD", true)],
          ["Available", selected.stock + " pairs"],
        ]}
      />
    </div>
  );
}
