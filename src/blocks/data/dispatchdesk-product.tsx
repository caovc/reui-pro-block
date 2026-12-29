import { ArrowUpRight, Pencil, Plus, Store, Trash2 } from "lucide-react";
import { useState } from "react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Rating } from "@/components/reui/rating";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableRow,
  TableCell,
  TableHead,
  TableHeader,
} from "@/components/ui/table";
import { FreeProductGallery } from "../commerce/product-carousels";
import { wishlistArtwork } from "../commerce/wishlist-artwork";
import { DispatchSheet, DispatchFrame, DispatchFacts, DispatchDetail } from "./dispatchdesk-sheet";
import { ProductEditor, VariantEditor, ShopPreview } from "./dispatchdesk-product-editor";
import { runner, productTotals, tones, variantName, variants } from "./dispatchdesk-product-model";
import { MiniTrend } from "./sparkline-primitives";
import { invoiceMoney } from "./grid-advanced-invoice-manager-model";
import { RecordDetails } from "./ops-record";

const pictures = [...Object.values(tones), "#839885", "#c69957"].map((tone) =>
  wishlistArtwork("shoe", tone),
);
const categories = ["Sneakers", "Running", "Lifestyle"];
const contributor = "Avery Hart";
const sku = "BT-6401";

export default function ProductPlanner({ block }: BlockProps) {
  const [product, setProduct] = useState(runner);
  const [rows, setRows] = useState(variants);
  const [removed, setRemoved] = useState(false);
  const [dialog, setDialog] = useState<{
    title: string;
    anchor: HTMLElement;
    index?: number;
  } | null>(null);
  const [updated, setUpdated] = useState(false);
  const totals = productTotals(rows);
  const close = () => setDialog(null);
  const saved = () => {
    setUpdated(true);
    close();
  };
  const open = (title: string, anchor: HTMLElement, index?: number) =>
    setDialog({ title, anchor, index });
  const actions = (
    <>
      <Button size="sm" variant="outline" onClick={(e) => open("Customer View", e.currentTarget)}>
        <Store />
        Customer View
      </Button>
      <Button
        size="sm"
        variant="outline"
        className="text-destructive"
        onClick={(e) => open("Remove product?", e.currentTarget)}
      >
        <Trash2 />
        Remove
      </Button>
      <Button size="sm" onClick={(e) => open("Edit Product", e.currentTarget)}>
        <Pencil />
        Edit Product
      </Button>
    </>
  );
  const profile = (
    <button
      type="button"
      className="hover:underline"
      onClick={(e) => open(contributor, e.currentTarget)}
    >
      {contributor}
    </button>
  );
  const active = dialog?.title;
  return (
    <DispatchSheet
      label={block.name}
      trigger="Open Stock Planner"
      title="Product Details & Analytics"
      description={"Inventory, analytics and variants for " + product.name}
      footer={
        removed ? <Button onClick={() => setRemoved(false)}>Restore product</Button> : actions
      }
    >
      {removed ? (
        <p role="status" className="rounded-lg border p-5 text-sm wrap-anywhere">
          {product.name} was removed from this catalog.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold wrap-anywhere">
                {product.name}
                <Badge variant={product.live ? "success-light" : "secondary"}>
                  {product.live ? "Live" : "Draft"}
                </Badge>
              </h2>
              <DispatchFacts
                items={[
                  ["SKU", sku],
                  ["Created", "16 Jan, 2026"],
                  ["Last Updated", updated ? "Just now" : "2 days ago"],
                ]}
              />
            </div>
            <div className="flex flex-wrap gap-1 max-sm:[&>button]:px-1.5 max-sm:[&>button]:text-xs max-sm:[&>button>svg]:hidden sm:gap-2">
              {actions}
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
              <DispatchFrame title="Inventory">
                <DispatchFacts
                  items={[
                    [
                      "Status",
                      <Badge
                        key="status"
                        variant={totals.offered.length ? "success-light" : "warning-light"}
                      >
                        {totals.status}
                      </Badge>,
                    ],
                    ["In Stock", totals.count.toLocaleString("en-US")],
                    ["Delta", (totals.delta > 0 ? "+" : "") + totals.delta],
                    ["Velocity", "0.24/day"],
                    ["Updated By", updated ? "You" : profile],
                  ]}
                />
              </DispatchFrame>
              <DispatchFrame title="Analytics">
                <div className="grid gap-4 sm:grid-cols-2">
                  {["Sales price", "Sales"].map((title, i) => (
                    <div key={title} className="grid min-w-0 gap-2">
                      <p className="text-xs text-muted-foreground">{title}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xl font-semibold">
                        {i ? "6,346" : "$96.23"}
                        <Badge variant="success-light">
                          <ArrowUpRight />
                          {i ? "18%" : "3.5%"}
                        </Badge>
                      </div>
                      <MiniTrend
                        label={title + " trend"}
                        area
                        keyboard
                        tooltips
                        height={58}
                        values={
                          i
                            ? [725, 903, 816, 1004, 817, 1033, 1048]
                            : [91, 98, 94, 99, 93, 97, 96.23]
                        }
                        color="var(--color-violet-500)"
                        domain={[i ? 500 : 72, "dataMax"]}
                        format={(v) =>
                          i
                            ? v.toLocaleString("en-US")
                            : invoiceMoney(Math.round(v * 100), "USD", true)
                        }
                      />
                    </div>
                  ))}
                </div>
              </DispatchFrame>
              <DispatchFrame
                flush
                title="Variants"
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => open("Manage Variants", e.currentTarget)}
                  >
                    <Plus />
                    Manage Variants
                  </Button>
                }
              >
                <Table>
                  <TableHeader>
                    <TableRow>
                      {["Size", "Color", "Price", "Available", "On Hand", "Edit"].map((k) => (
                        <TableHead className="text-xs" key={k}>
                          {k}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell>EU {row.size}</TableCell>
                        <TableCell>
                          <span
                            className="me-1 inline-block size-2.5 rounded-full border"
                            style={{ background: tones[row.color] }}
                          />
                          {row.color}
                        </TableCell>
                        <TableCell>{invoiceMoney(row.price, "USD", true)}</TableCell>
                        <TableCell>
                          <Badge variant={row.available ? "success-light" : "secondary"}>
                            {row.available ? "Yes" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell>{row.stock}</TableCell>
                        <TableCell>
                          <Button
                            aria-label={"Edit " + variantName(row)}
                            size="icon-sm"
                            variant="ghost"
                            onClick={(e) => open("Edit " + variantName(row), e.currentTarget, i)}
                          >
                            <Pencil />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DispatchFrame>
            </div>
            <aside className="min-w-0 space-y-4">
              <FreeProductGallery name={product.name} images={pictures} aspect="aspect-[4/3]" />
              <p className="text-sm text-muted-foreground wrap-anywhere">{product.description}</p>
              <RecordDetails
                items={[
                  [
                    "Category",
                    <div key="category" className="flex flex-wrap gap-1">
                      {categories.map((c) => (
                        <button type="button" key={c} onClick={(e) => open(c, e.currentTarget)}>
                          <Badge variant="outline">{c}</Badge>
                        </button>
                      ))}
                    </div>,
                  ],
                  ["Fit", "True to size"],
                  [
                    "Colors",
                    <div key="colors" className="flex gap-1.5">
                      {Object.entries(tones).map(([label, tone]) => (
                        <span
                          key={label}
                          title={label}
                          className="size-4 rounded-full border"
                          style={{ background: tone }}
                        />
                      ))}
                    </div>,
                  ],
                  ["Sizes", "EU 39–45 · US 6–12 · UK 5.5–11.5"],
                  [
                    "Rating",
                    <div key="rating" className="flex flex-wrap items-center gap-2">
                      <Rating size="sm" rating={4.5} />
                      <button
                        className="hover:underline"
                        onClick={(e) => open("834 reviews", e.currentTarget)}
                      >
                        834 reviews
                      </button>
                    </div>,
                  ],
                  ["Uploaded by", profile],
                ]}
              />
            </aside>
          </div>
        </>
      )}
      {dialog && (
        <DispatchDetail
          title={dialog.title}
          description={
            active === "Manage Variants"
              ? "Add a size and color to this product."
              : product.name + " · " + sku
          }
          onClose={close}
          returnTo={dialog.anchor}
        >
          {active === "Edit Product" ? (
            <ProductEditor
              product={product}
              onSave={(v) => {
                setProduct(v);
                saved();
              }}
            />
          ) : active === "Customer View" ? (
            <ShopPreview product={product} rows={rows} />
          ) : active === "Remove product?" ? (
            <>
              <p className="text-sm">
                The product will be hidden. You can restore its variants and stock during this
                preview.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setRemoved(true);
                    close();
                  }}
                >
                  Remove product
                </Button>
              </div>
            </>
          ) : active === contributor ? (
            <RecordDetails
              items={[
                ["Team", "Product catalog"],
                ["Last upload", "16 Jan, 2026"],
                ["Variants", rows.length],
              ]}
            />
          ) : active === "834 reviews" ? (
            <>
              <Rating rating={4.5} showValue />
              <RecordDetails
                items={[
                  ["5 stars", "612"],
                  ["4 stars", "115"],
                  ["3 stars", "65"],
                  ["2 stars", "24"],
                  ["1 star", "18"],
                ]}
              />
            </>
          ) : categories.includes(dialog.title) ? (
            <RecordDetails
              items={[
                ["Collection", dialog.title],
                ["In stock", totals.count],
                ["Available variants", totals.offered.map(variantName).join(", ") || "None"],
              ]}
            />
          ) : (
            <VariantEditor
              rows={rows}
              index={dialog.index ?? rows.length}
              onSave={(v) => {
                setRows(v);
                saved();
              }}
            />
          )}
        </DispatchDetail>
      )}
    </DispatchSheet>
  );
}
