import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Choice } from "../application/wizard-billing-fields";
import { PlanningNumber } from "./grid-advanced-planning-controls";
import { PeopleForm } from "./members-controls";
import { DirectoryDetails, DetailRows } from "./members-details";
import { StockSheet } from "./stock-actions";
import { StockBadge } from "./stock-cells";
import {
  addProduct,
  categories,
  compactStock,
  countLots,
  newProduct,
  money,
  reportDay,
  type NewProduct,
} from "./overview-stock-model";
import type { StockOverview } from "./overview-stock";
import { ProductIdentity, ProductRating, ProductIcon } from "./overview-stock-cells";

function ProductForm({ stock }: { stock: StockOverview }) {
  const [product, update] = useState(newProduct);
  const [error, setError] = useState("");
  const field = (
    label: string,
    name: keyof Pick<NewProduct, "price" | "cost" | "point" | "onHand">,
  ) => {
    const currency = name === "price" || name === "cost";
    const edit = (next: number | null) => update((row) => ({ ...row, [name]: next }));
    return (
      <PlanningNumber
        label={label}
        kind={currency ? "money" : "count"}
        value={product[name]}
        nullable
        max={currency ? 10000 : 100000}
        onCommit={edit}
        onDraftChange={edit}
      />
    );
  };
  return (
    <PeopleForm
      controls={stock.controls}
      title="New product"
      description="Add a local item to the Main Warehouse catalog."
      accept="Add product"
      error={error}
      submit={() => {
        const result = addProduct(stock.catalog, product);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        stock.filterCategory("");
        stock.save(result.value, "Product added to the local catalog.");
      }}
    >
      <label className="grid gap-2 text-sm font-medium">
        Product name
        <Input
          value={product.name}
          autoComplete="off"
          maxLength={64}
          onChange={(event) => update({ ...product, name: event.target.value })}
        />
      </label>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="grid min-w-0 gap-2 text-sm font-medium">
          SKU
          <Input
            value={product.sku}
            autoComplete="off"
            maxLength={24}
            onChange={(event) => update({ ...product, sku: event.target.value })}
          />
        </label>
        <Choice
          label="Category"
          options={categories.map((row) => row.name)}
          value={product.category}
          change={(category) => update({ ...product, category })}
        />
      </div>
      <label className="grid gap-2 text-sm font-medium">
        Supplier
        <Input
          value={product.supplier}
          autoComplete="off"
          maxLength={56}
          onChange={(event) => update({ ...product, supplier: event.target.value })}
        />
      </label>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        {field("Retail price", "price")}
        {field("Unit cost", "cost")}
        {field("On hand", "onHand")}
        {field("Reorder point", "point")}
      </div>
    </PeopleForm>
  );
}

function CountForm({ stock }: { stock: StockOverview }) {
  const [counts, update] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(stock.rows.map((row) => [row.id, row.onHand])),
  );
  const [error, setError] = useState("");
  const changes = stock.rows.filter((row) => row.onHand !== counts[row.id]).length;
  return (
    <PeopleForm
      className="sm:max-w-lg"
      controls={stock.controls}
      title="Cycle count"
      description="Record physical counts for each location. Only changed quantities enter the local ledger."
      accept="Apply counts"
      disabled={changes === 0}
      error={error}
      submit={() => {
        const result = countLots(stock.book, counts);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        stock.save(
          { ...stock.catalog, book: result.value },
          "Updated " + changes + " local stock counts.",
        );
      }}
    >
      <div className="divide-y">
        {stock.rows.map((row) => {
          const edit = (next: number | null) => update((counts) => ({ ...counts, [row.id]: next }));
          return (
            <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0 flex-1 basis-36">
                <p className="text-sm font-medium">{row.name}</p>
                <p className="text-xs text-muted-foreground">
                  {row.sku} · {row.location}
                </p>
              </div>
              <PlanningNumber
                label={"Count " + row.sku}
                kind="count"
                value={counts[row.id]}
                nullable
                dense
                onCommit={edit}
                onDraftChange={edit}
              />
            </div>
          );
        })}
      </div>
    </PeopleForm>
  );
}

export function StockPanels({ stock }: { stock: StockOverview }) {
  const { panel, controls, sheet, book, rows, save, shop, facts, period } = stock;
  if (sheet)
    return (
      <StockSheet
        request={sheet}
        view={shop ? "health" : "ledger"}
        today={reportDay}
        book={book}
        choices={rows}
        renderProduct={(row) => <ProductIdentity row={row} />}
        fallback={stock.fallback}
        close={stock.closeSheet}
        save={(next, message) => save({ book: next, facts }, message)}
      />
    );
  if (!panel) return null;
  if (panel.kind === "new") return <ProductForm stock={stock} />;
  if (panel.kind === "count") return <CountForm stock={stock} />;
  if (panel.kind === "product") {
    const { row, trigger } = panel;
    const product = facts[row.sku];
    return (
      <DirectoryDetails
        member
        controls={controls}
        title="Product detail"
        description={row.name}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                controls.close();
                stock.request("adjust", [row], trigger);
              }}
            >
              Adjust stock
            </Button>
            <Button
              onClick={() => {
                controls.close();
                stock.request("order", [row], trigger);
              }}
            >
              Reorder
            </Button>
          </>
        }
      >
        <div className="grid gap-5 p-4">
          <ProductIdentity row={row} />
          <DetailRows
            rows={[
              ["Status", <StockBadge key="status" status={row.status} />],
              ["Category", row.category],
              ["Warehouse", row.location],
              ["Price", money(product.price)],
              ["Unit cost", money(row.costCents)],
              ["On hand", row.onHand],
              ["Reorder point", row.point],
              ["Draft quantity", row.pending],
              ["Rating", <ProductRating key="rating" facts={product} />],
            ]}
          />
        </div>
      </DirectoryDetails>
    );
  }
  if (panel.kind === "report")
    return (
      <PeopleForm
        controls={controls}
        title="Inventory report"
        description={period + " through Jun 25, 2026. Current values include local adjustments."}
        accept="Export summary"
        submit={() => {
          stock.report();
          controls.close();
        }}
      >
        <DetailRows
          rows={stock.summary.stats.map((stat) => [
            stat.name,
            compactStock(stat.value, stat.money) + " (" + stat.delta + "%)",
          ])}
        />
      </PeopleForm>
    );
  const retail = panel.kind === "categories";
  return (
    <DirectoryDetails
      member
      controls={controls}
      title={retail ? "All categories" : "Low stock alerts"}
      description={
        retail
          ? "Browse the catalog by category."
          : "All tracked SKUs at or below the reorder point."
      }
      actions={<Button onClick={controls.close}>Done</Button>}
    >
      <div className="divide-y p-4">
        {retail
          ? categories.map(({ name }) => (
              <Button
                key={name}
                variant="ghost"
                className="h-auto w-full justify-start py-3"
                onClick={() => {
                  stock.filterCategory(name);
                  controls.close();
                  requestAnimationFrame(() => document.getElementById("shop-products")?.focus());
                }}
              >
                <ProductIcon category={name} small />
                {name}
                <span className="ms-auto">
                  {rows.filter((row) => row.category === name).length}
                </span>
              </Button>
            ))
          : rows
              .filter((row) => row.status !== "In stock")
              .map((row) => (
                <div key={row.id} className="grid gap-2 py-3">
                  <ProductIdentity row={row} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StockBadge status={row.status} />
                    <span className="text-xs text-muted-foreground">
                      {row.available} available · reorder at {row.point}
                    </span>
                  </div>
                </div>
              ))}
        {!retail && rows.every((row) => row.status === "In stock") && (
          <p>No alerts in the working set.</p>
        )}
      </div>
    </DirectoryDetails>
  );
}
