import { useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from "react";
import { Download, ImagePlus, Package, Plus } from "lucide-react";
import type { PaginationState } from "@tanstack/react-table";
import { DomainRecordGrid, type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { Badge } from "@/components/reui/badge";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/templates/workflow/free/flowly-toggle-group";
import { downloadFile } from "@/lib/download";
import { useFileUpload } from "@/hooks/use-file-upload";
import {
  addMerchantSku,
  merchantCategories,
  merchantCollections,
  merchantDaysOfCover,
  merchantInventoryCsv,
  merchantSkuStatus,
  merchantStatusLabels,
  newMerchantSkuDraft,
  readMerchantInventorySummary,
  selectMerchantSkus,
  type MerchantInventoryBook,
  type MerchantSku,
  type MerchantSkuDraft,
  type MerchantStockStatus,
} from "./merchant-inventory-model";
import "./merchant-inventory.css";

// The real free ReUI DataGrid supplies the table, row model, column controls,
// scroll area and pagination. Select/NumberField/ToggleGroup keep their existing
// free implementations, including the actual Base and Radix foundation paths.
export function MerchantSkuTable({
  book,
  rows,
  pagination,
  onPaginationChange,
}: {
  book: MerchantInventoryBook;
  rows: MerchantSku[];
  pagination: PaginationState;
  onPaginationChange: (pagination: PaginationState) => void;
}) {
  const fields: DomainField<MerchantSku>[] = [
    {
      id: "sku",
      title: "SKU",
      size: 360,
      value: (sku) => sku.name,
      render: (sku) => (
        <div className="merchant-sku-identity">
          <span className="merchant-sku-art" aria-hidden="true">
            {sku.photoDataUrl ? <img src={sku.photoDataUrl} alt="" /> : <Package />}
          </span>
          <span>
            <strong>{sku.name}</strong>
            <small>{sku.sku}</small>
            <small>{book.suppliers.find((supplier) => supplier.id === sku.supplierId)?.name}</small>
          </span>
        </div>
      ),
    },
    {
      id: "category",
      title: "Category",
      size: 175,
      value: (sku) => sku.category,
      render: (sku) => (
        <span className="merchant-sku-category">
          <span>{sku.category}</span>
          <Badge variant="secondary" size="xs">
            {sku.assortment}
          </Badge>
        </span>
      ),
    },
    {
      id: "onHand",
      title: "On hand",
      size: 155,
      value: (sku) => sku.onHand,
      render: (sku) => (
        <span className="merchant-sku-reading">
          <strong>{sku.onHand.toLocaleString("en-US")}</strong>
          <small>reorder at {sku.reorderPoint.toLocaleString("en-US")}</small>
        </span>
      ),
    },
    {
      id: "cover",
      title: "Days of cover",
      size: 170,
      value: merchantDaysOfCover,
      render: (sku) => {
        const days = merchantDaysOfCover(sku);
        return (
          <span className="merchant-sku-cover">
            <span>{days === null ? "—" : `${days}d`}</span>
            {days !== null && (
              <span className="merchant-sku-cover-track" aria-hidden="true">
                <span
                  style={{ width: `${Math.min(100, (days / 45) * 100)}%` }}
                  data-low={days < 14 ? "true" : undefined}
                />
              </span>
            )}
          </span>
        );
      },
    },
    {
      id: "status",
      title: "Status",
      size: 140,
      value: merchantSkuStatus,
      render: (sku) => {
        const status = merchantSkuStatus(sku);
        return (
          <Badge
            variant={
              status === "in-stock"
                ? "success-light"
                : status === "low-stock"
                  ? "warning-light"
                  : status === "out-of-stock"
                    ? "destructive-light"
                    : "secondary"
            }
            size="sm"
          >
            {merchantStatusLabels[status]}
          </Badge>
        );
      },
    },
  ];
  return (
    <DomainRecordGrid
      data={rows}
      fields={fields}
      getRowId={(sku) => sku.id}
      pagination={pagination}
      onPaginationChange={onPaginationChange}
      paginationControls={{ sizes: [5, 10, 25, 50], className: "merchant-stock-pagination" }}
      scrollArea="horizontal"
      className="merchant-stock-table"
      layout={{ dense: true, cellBorder: false }}
    />
  );
}

function MerchantChoice({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function StockNumber({
  id,
  label,
  value,
  onChange,
  description,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  description: string;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NumberField
        id={id}
        min={0}
        max={1_000_000}
        step={1}
        value={value}
        onValueChange={(next) => onChange(next ?? 0)}
      >
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
      <FieldDescription>{description}</FieldDescription>
    </Field>
  );
}

export function NewMerchantSku({
  book,
  open,
  onOpenChange,
  onCreate,
  canDraftPo,
  opener,
  title = "New SKU",
  submitLabel = "Create SKU",
  showPricing = false,
}: {
  book: MerchantInventoryBook;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (draft: MerchantSkuDraft) => void;
  canDraftPo: boolean;
  opener: RefObject<HTMLButtonElement | null>;
  title?: string;
  submitLabel?: string;
  showPricing?: boolean;
}) {
  const [draft, setDraft] = useState(() => newMerchantSkuDraft(book));
  const [error, setError] = useState("");
  const photoReader = useRef<FileReader | null>(null);
  const [photoPending, setPhotoPending] = useState(false);
  const update = <K extends keyof MerchantSkuDraft>(key: K, value: MerchantSkuDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const days = draft.dailyDemand > 0 ? Math.floor(draft.onHand / draft.dailyDemand) : 0;
  // Actual free ReUI c-file-upload-2 hook retains native file selection,
  // drag/drop, type/size validation and Blob previews. Persist only the user's
  // selected image in this local SKU record; no remote upload is performed.
  const [photoState, photoActions] = useFileUpload({
    accept: "image/png,image/jpeg",
    maxFiles: 1,
    maxSize: 2 * 1024 * 1024,
    multiple: false,
    onFilesChange: (files) => {
      photoReader.current?.abort();
      const file = files[0]?.file;
      if (!(file instanceof File)) {
        update("photoDataUrl", undefined);
        setPhotoPending(false);
        return;
      }
      const reader = new FileReader();
      photoReader.current = reader;
      setPhotoPending(true);
      reader.onload = () => {
        if (photoReader.current !== reader) return;
        update("photoDataUrl", String(reader.result));
        setPhotoPending(false);
        setError("");
      };
      reader.onerror = () => {
        setError("The image could not be read. Choose another file.");
        setPhotoPending(false);
      };
      reader.readAsDataURL(file);
    },
  });
  useEffect(() => () => photoReader.current?.abort(), []);
  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      onCreate(draft);
      onOpenChange(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "The SKU could not be added.");
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="merchant-sku-dialog"
        onCloseAutoFocus={(event) => {
          if (opener.current?.isConnected) {
            event.preventDefault();
            opener.current.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Add a product to the chain's stock list.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="merchant-sku-form">
          <div className="merchant-sku-form-body">
            <fieldset>
              <legend>Product</legend>
              <div
                className="merchant-sku-photo-row"
                data-dragging={photoState.isDragging ? "true" : undefined}
                onDragEnter={photoActions.handleDragEnter}
                onDragLeave={photoActions.handleDragLeave}
                onDragOver={photoActions.handleDragOver}
                onDrop={photoActions.handleDrop}
              >
                <Button
                  type="button"
                  variant="outline"
                  className="merchant-sku-photo"
                  aria-label="Upload photo"
                  onClick={photoActions.openFileDialog}
                >
                  {photoState.files[0]?.preview ? (
                    <img src={photoState.files[0].preview} alt="Product photo preview" />
                  ) : (
                    <ImagePlus />
                  )}
                </Button>
                <span>
                  <strong>Add a photo</strong>
                  <small>PNG, JPG up to 2MB</small>
                </span>
                <input
                  {...photoActions.getInputProps({ "aria-label": "Product photo" })}
                  className="sr-only"
                />
                {photoState.files.length > 0 && (
                  <Button type="button" variant="ghost" size="sm" onClick={photoActions.clearFiles}>
                    Remove photo
                  </Button>
                )}
              </div>
              {photoState.errors.map((message) => (
                <p role="alert" className="merchant-sku-form-error" key={message}>
                  {message}
                </p>
              ))}
              <Field>
                <FieldLabel htmlFor="merchant-sku-name">Name</FieldLabel>
                <Input
                  id="merchant-sku-name"
                  value={draft.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="Cove portable speaker"
                  autoFocus
                />
              </Field>
              <div className="merchant-sku-form-pair">
                <MerchantChoice
                  id="merchant-sku-category"
                  label="Category"
                  value={draft.category}
                  onChange={(value) => update("category", value as MerchantSkuDraft["category"])}
                  options={merchantCategories.map((value) => ({ value, label: value }))}
                />
                <MerchantChoice
                  id="merchant-sku-supplier"
                  label="Supplier"
                  value={draft.supplierId}
                  onChange={(value) => update("supplierId", value)}
                  options={book.suppliers.map((supplier) => ({
                    value: supplier.id,
                    label: supplier.name,
                  }))}
                />
              </div>
              <Field>
                <FieldLabel>Collection</FieldLabel>
                <ToggleGroup
                  aria-label="Collection"
                  value={[draft.assortment]}
                  onValueChange={(values) => {
                    const value = values[0];
                    if (merchantCollections.includes(value as MerchantSkuDraft["assortment"]))
                      update("assortment", value as MerchantSkuDraft["assortment"]);
                  }}
                  spacing={0}
                  variant="outline"
                >
                  {merchantCollections.map((value) => (
                    <ToggleGroupItem value={value} key={value}>
                      {value}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="merchant-sku-notes">Notes</FieldLabel>
                <Textarea
                  id="merchant-sku-notes"
                  value={draft.notes}
                  onChange={(event) => update("notes", event.target.value)}
                  placeholder="Bin location, shelf label or supplier terms"
                />
              </Field>
            </fieldset>
            {showPricing && (
              <fieldset>
                <legend>Pricing</legend>
                <div className="merchant-sku-form-pair">
                  {(
                    [
                      ["unitPriceCents", "List Price", "Retail price per unit."],
                      ["unitCostCents", "Unit Cost", "Purchase cost per unit."],
                    ] as const
                  ).map(([key, label, description]) => (
                    <Field key={key}>
                      <FieldLabel htmlFor={`merchant-sku-${key}`}>{label}</FieldLabel>
                      <NumberField
                        id={`merchant-sku-${key}`}
                        min={0}
                        max={10_000_000}
                        step={0.01}
                        value={draft[key] / 100}
                        format={{ style: "currency", currency: "USD" }}
                        onValueChange={(value) => update(key, Math.round((value ?? 0) * 100))}
                      >
                        <NumberFieldGroup>
                          <NumberFieldDecrement />
                          <NumberFieldInput />
                          <NumberFieldIncrement />
                        </NumberFieldGroup>
                      </NumberField>
                      <FieldDescription>{description}</FieldDescription>
                    </Field>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend>Stock</legend>
              <div className="merchant-sku-form-pair">
                <StockNumber
                  id="merchant-sku-on-hand"
                  label="On Hand"
                  value={draft.onHand}
                  onChange={(value) => update("onHand", value)}
                  description="Units across every location."
                />
                <StockNumber
                  id="merchant-sku-reorder"
                  label="Reorder Point"
                  value={draft.reorderPoint}
                  onChange={(value) => update("reorderPoint", value)}
                  description="Below this, the SKU runs low."
                />
              </div>
              <StockNumber
                id="merchant-sku-daily"
                label="Daily Sales"
                value={draft.dailyDemand}
                onChange={(value) => update("dailyDemand", value)}
                description="Units sold a day across every store."
              />
              <p className="merchant-sku-form-hint">
                Covers {days} days at {draft.dailyDemand} a day
                {draft.dailyDemand > 0
                  ? `, and the reorder point holds ${Math.floor(draft.reorderPoint / draft.dailyDemand)} days of sales.`
                  : "."}
              </p>
            </fieldset>
            <fieldset>
              <legend>Alerts</legend>
              {(
                [
                  ["stockAlerts", "Stock alerts", "Highlight this SKU when stock needs attention."],
                  [
                    "reorderAlerts",
                    "Alert at reorder point",
                    `When on hand drops below ${draft.reorderPoint}.`,
                  ],
                  [
                    "autoDraftPo",
                    "Draft a PO automatically",
                    canDraftPo
                      ? `Draft ${Math.ceil(draft.dailyDemand * 30)} units, 30 days of sales.`
                      : "Manage purchase orders in Buying.",
                  ],
                ] as const
              ).map(([key, label, description]) => (
                <Field key={key} orientation="horizontal">
                  <div>
                    <FieldLabel htmlFor={`merchant-sku-${key}`}>{label}</FieldLabel>
                    <FieldDescription>{description}</FieldDescription>
                  </div>
                  <Switch
                    id={`merchant-sku-${key}`}
                    checked={draft[key]}
                    disabled={key === "autoDraftPo" && !canDraftPo}
                    onCheckedChange={(value) => update(key, value)}
                  />
                </Field>
              ))}
            </fieldset>
            <fieldset>
              <legend>Ownership</legend>
              <MerchantChoice
                id="merchant-sku-buyer"
                label="Buyer"
                value={draft.buyerId}
                onChange={(value) => update("buyerId", value)}
                options={book.buyers.map((buyer) => ({ value: buyer.id, label: buyer.name }))}
              />
            </fieldset>
            {error && (
              <p role="alert" className="merchant-sku-form-error">
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="merchant-sku-footer">
            <span>
              {draft.onHand === 0
                ? "Out of stock"
                : draft.onHand < draft.reorderPoint
                  ? "Low stock"
                  : "In stock"}
              , {days} days of cover
            </span>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!draft.name.trim() || photoPending}>
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MerchantInventory({
  book,
  onChange,
  onDraftPo,
}: {
  book: MerchantInventoryBook;
  onChange: (book: MerchantInventoryBook) => void;
  onDraftPo?: (sku: MerchantSku, units: number, nextBook: MerchantInventoryBook) => void;
}) {
  const [status, setStatus] = useState<MerchantStockStatus | "all">("all");
  const [category, setCategory] = useState("all");
  const [supplier, setSupplier] = useState("all");
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 5 });
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const addSku = useRef<HTMLButtonElement>(null);
  const summary = readMerchantInventorySummary(book);
  const rows = useMemo(
    () => selectMerchantSkus(book, { status, category, supplierId: supplier }),
    [book, status, category, supplier],
  );
  const firstPage = () => setPagination((current) => ({ ...current, pageIndex: 0 }));
  return (
    <section
      className="merchant-inventory"
      aria-labelledby="merchant-stock-title"
      data-merchant-inventory
    >
      <header className="merchant-stock-heading">
        <div>
          <h2 id="merchant-stock-title">Stock By SKU</h2>
          <p>Every SKU tracked across Central DC, East DC, and the chain's stores</p>
        </div>
        <div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadFile("merchant-stock.csv", merchantInventoryCsv(book, rows), "text/csv")
            }
          >
            <Download />
            Export
          </Button>
          <Button ref={addSku} size="sm" onClick={() => setAdding(true)}>
            <Plus />
            Add SKU
          </Button>
        </div>
      </header>
      <div className="merchant-stock-toolbar">
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as MerchantStockStatus | "all");
            firstPage();
          }}
        >
          <TabsList variant="line" aria-label="Stock status">
            <TabsTrigger value="all">
              All SKUs <span>{summary.total}</span>
            </TabsTrigger>
            {(Object.keys(merchantStatusLabels) as MerchantStockStatus[]).map((value) => (
              <TabsTrigger key={value} value={value}>
                {merchantStatusLabels[value]} <span>{summary.statusCounts[value]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="merchant-stock-filters">
          <MerchantChoice
            id="merchant-stock-category"
            label="Category"
            value={category}
            onChange={(value) => {
              setCategory(value);
              firstPage();
            }}
            options={[
              { value: "all", label: "All categories" },
              ...merchantCategories.map((value) => ({ value, label: value })),
            ]}
          />
          <MerchantChoice
            id="merchant-stock-supplier"
            label="Supplier"
            value={supplier}
            onChange={(value) => {
              setSupplier(value);
              firstPage();
            }}
            options={[
              { value: "all", label: "All suppliers" },
              ...book.suppliers.map((value) => ({ value: value.id, label: value.name })),
            ]}
          />
        </div>
      </div>
      <MerchantSkuTable
        book={book}
        rows={rows}
        pagination={pagination}
        onPaginationChange={setPagination}
      />
      <p role="status" className="sr-only">
        {notice}
      </p>
      {adding && (
        <NewMerchantSku
          book={book}
          open={adding}
          onOpenChange={setAdding}
          canDraftPo={!!onDraftPo}
          opener={addSku}
          onCreate={(draft) => {
            const next = addMerchantSku(book, draft);
            const created = next.skus.at(-1)!;
            if (
              created.autoDraftPo &&
              created.onHand < created.reorderPoint &&
              created.dailyDemand > 0 &&
              onDraftPo
            ) {
              onDraftPo(created, Math.ceil(created.dailyDemand * 30), next);
            } else {
              onChange(next);
            }
            setStatus("all");
            setCategory("all");
            setSupplier("all");
            setPagination((current) => ({
              ...current,
              pageIndex: Math.floor((next.skus.length - 1) / current.pageSize),
            }));
            setNotice(`${created.name} added. ${next.skus.length} SKUs in inventory.`);
          }}
        />
      )}
    </section>
  );
}
