// Reuse the product wizard's original shoe illustrations, price rules,
// image snapshots and select fields. Drafts live in this preview only.
import { useState } from "react";
import { Save, ShoppingBag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { BlockMeta } from "@/data/types";
import type { FileMetadata, FileWithPreview } from "@/hooks/use-file-upload";
import { EntryCard, EntryField, EntryRow } from "./editor-customer-card";
import { DescriptionChoices, PrefixedInput } from "./editor-customer-inputs";
import { useEntry } from "./editor-customer-state";
import { CommerceRules, StatusMark, VisibilityChoice } from "./editor-product-fields";
import { ProductMedia } from "./editor-product-media";
import {
  categories,
  collectionNames,
  fulfillmentChoices,
  initialProduct,
  kinds,
  listingErrors,
  listingSummary,
  listingReceipt,
  type Listing,
} from "./editor-product-model";
import { SpecialtyPicker } from "./editor-profile-fields";
import { Choice } from "./wizard-product-fields";
import { snapshotPhotos, starterPhotos } from "./wizard-product-media";

type SavedListing = { listing: Listing; photos: FileMetadata[] };

export default function ProductEditor({ block }: { block: BlockMeta }) {
  const { draft, update, restore, row, input, check } = useEntry(initialProduct, listingErrors);
  const [gallery, setGallery] = useState(() => ({ version: 0, photos: starterPhotos.slice(0, 2) }));
  const [files, setFiles] = useState<FileWithPreview[]>(() =>
    gallery.photos.map((file) => ({
      id: file.id,
      file,
      preview: file.url,
    })),
  );
  const [saved, setSaved] = useState<SavedListing>();

  async function saveDraft() {
    const photos = await snapshotPhotos(files);
    setSaved({ listing: draft, photos });
  }

  function restoreDraft() {
    if (!saved) return;
    restore(saved.listing);
    // Mount a fresh upload hook with durable snapshots. Removed local files
    // may already have had their temporary object URLs revoked.
    setGallery((current) => ({ version: current.version + 1, photos: saved.photos }));
  }

  const changed =
    saved &&
    (draft !== saved.listing ||
      files.length !== saved.photos.length ||
      files.some((file, index) => file.id !== saved.photos[index].id));

  return (
    <EntryCard
      name={block.name}
      title="Create Product"
      description="Add product details, photos, prices and delivery options."
      badge={<StatusMark value={draft.status} />}
      summary={listingSummary(draft, files.length)}
      action={{ save: saveDraft, restore: changed ? restoreDraft : undefined, icon: <Save /> }}
      submitLabel="Create Product"
      icon={<ShoppingBag />}
      check={check}
      delay={1200}
      receipt={listingReceipt(draft, files.length)}
    >
      <EntryRow
        title="Product Media"
        description="Thumbnails for the catalog."
        hint="Choose up to five JPEG, PNG or WebP images, up to 5 MB each. Files stay in this preview."
      >
        <ProductMedia key={gallery.version} initialFiles={gallery.photos} onFiles={setFiles} />
      </EntryRow>
      <EntryRow {...row("name")} title="Product Name" description="Name shown in the store.">
        <Input
          {...input("name")}
          maxLength={120}
          value={draft.name}
          onChange={(event) => update({ name: event.target.value })}
        />
      </EntryRow>
      <EntryRow
        {...row("description")}
        title="Description"
        description="Short copy for the product page."
        top
      >
        <Textarea
          {...input("description")}
          className="min-h-24"
          value={draft.description}
          onChange={(event) => update({ description: event.target.value })}
        />
      </EntryRow>
      <EntryRow {...row("category")} title="Category" description="Primary shopping category.">
        <Choice
          id={input("category").id}
          label="Category"
          items={categories}
          value={draft.category}
          onChange={(category) => update({ category })}
        />
      </EntryRow>
      <EntryRow title="Product Type" description="How buyers receive their order." top>
        <DescriptionChoices
          label="Product Type"
          options={kinds}
          value={draft.kind}
          onChange={(kind) => update({ kind })}
        />
      </EntryRow>
      <EntryRow title="Pricing" description="Selling and comparison prices." top>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {(
            [
              ["price", "Price"],
              ["compare", "Compare At"],
            ] as const
          ).map(([key, title]) => (
            <EntryField key={key} title={title} {...row(key)}>
              <PrefixedInput
                {...input(key)}
                addon="$"
                inputMode="decimal"
                value={draft[key]}
                onChange={(event) => update({ [key]: event.target.value })}
              />
            </EntryField>
          ))}
        </div>
      </EntryRow>
      <EntryRow title="Inventory" description="Item code and available stock." top>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <EntryField title="SKU" {...row("sku")}>
            <Input
              {...input("sku")}
              value={draft.sku}
              onChange={(event) => update({ sku: event.target.value })}
            />
          </EntryField>
          <EntryField title="Quantity" {...row("quantity")}>
            <Input
              {...input("quantity")}
              inputMode="numeric"
              disabled={!draft.track}
              value={draft.quantity}
              onChange={(event) => update({ quantity: event.target.value })}
            />
          </EntryField>
        </div>
      </EntryRow>
      <EntryRow title="Commerce Rules" description="Inventory and tax settings." top>
        <CommerceRules draft={draft} update={update} />
      </EntryRow>
      <EntryRow
        {...row("fulfillment")}
        title="Fulfillment"
        description="How the order is completed."
      >
        <Choice
          id={input("fulfillment").id}
          label="Fulfillment"
          value={draft.fulfillment}
          items={fulfillmentChoices}
          onChange={(fulfillment) => update({ fulfillment })}
        />
      </EntryRow>
      <EntryRow
        {...row("collections")}
        title="Collections"
        description="Groups featured in the store."
        hint="Search for a collection to include this item in more than one group."
      >
        <SpecialtyPicker
          {...input("collections")}
          label="Collections"
          items={collectionNames}
          value={draft.collections}
          placeholder="Add collection"
          empty="No matching collections."
          onChange={(collections) => update({ collections })}
        />
      </EntryRow>
      <EntryRow {...row("status")} title="Status" description="Visibility in the store.">
        <VisibilityChoice
          id={input("status").id}
          value={draft.status}
          onChange={(status) => update({ status })}
        />
      </EntryRow>
    </EntryCard>
  );
}
