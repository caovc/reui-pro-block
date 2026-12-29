import { memo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { svgImage } from "@/lib/demo-artwork";
import { CollectionSelect } from "./category-card-variants/filters";
import { CartAction, ProductPrice, ProductWish, RatingStars } from "./product-detail-grid-shared";
import { wishlistArtwork, type WishlistArt } from "./wishlist-artwork";
import {
  colors,
  filterChips,
  matchingProducts,
  type FacetDraft,
  type Product,
} from "./facet-model";
import type { Facets } from "./facet-state";

const artwork: Record<string, WishlistArt> = {
  Outerwear: "coat",
  Knitwear: "sweater",
  Tops: "shirt",
  Bottoms: "trouser",
  Footwear: "shoe",
  Shoes: "shoe",
  Bags: "bag",
};

function productImage(product: Product) {
  const tone = colors[product.color];
  if (product.category !== "Dresses") return wishlistArtwork(artwork[product.category], tone);
  // The collection artwork has no dress silhouette. Keep its warm studio backdrop.
  return svgImage(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 720">' +
      '<rect width="600" height="720" fill="#e4e7df"/><circle cx="544" cy="97" r="230" fill="#fff" opacity=".18"/>' +
      '<ellipse cx="300" cy="614" rx="142" ry="18" fill="#525e4e" opacity=".08"/>' +
      '<path d="M220 152l48-19q32 72 64 0l48 19 45 97-58 30-12-32-8 60 76 266q-123 44-246 0l76-266-8-60-12 32-58-30Z" fill="' +
      tone +
      '"/>' +
      '<path d="M250 309h100m-76 15-32 245m84-245 32 245m-58-242v258" fill="none" stroke="#fff" stroke-opacity=".19" stroke-width="10"/></svg>',
  );
}

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "low", label: "Price low to high" },
  { value: "high", label: "Price high to low" },
  { value: "rating", label: "Top rated" },
];

function Purchase({ product, filters }: { product: Product; filters: FacetDraft }) {
  const [size, setSize] = useState(
    () => product.sizes.find((value) => filters.size.includes(value)) ?? product.sizes[0],
  );
  const detail = product.color + " · " + (size === "One" ? "One size" : "Size " + size);
  return (
    <div className="mt-auto flex min-w-0 flex-wrap gap-2">
      {product.available && product.sizes.length > 1 && (
        <div className="min-w-20 flex-1">
          <CollectionSelect
            label={"Size for " + product.name + " in " + product.color}
            value={size}
            onChange={setSize}
            options={product.sizes.map((value) => ({ value, label: value }))}
          />
        </div>
      )}
      <CartAction
        key={size}
        disabled={!product.available}
        name={product.name}
        detail={detail}
        price={product.price}
        className="grow"
      >
        {product.available ? "Add to cart" : "Out of stock"}
      </CartAction>
    </div>
  );
}

export const FacetResults = memo(function FacetResults({
  catalog,
  products,
  applied,
  edit,
}: Pick<Facets, "catalog" | "products" | "applied"> & { edit?: () => void }) {
  const [sort, setSort] = useState("featured");
  if (!applied) return null;
  const matches = matchingProducts(products, applied, sort);
  return (
    <section
      aria-label="Filtered collection"
      className="mx-auto flex w-full max-w-5xl flex-col gap-5"
    >
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
            The collection
          </h2>
          <p role="status" className="mt-1 text-sm text-muted-foreground">
            {matches.length} {matches.length === 1 ? "product" : "products"} found
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {edit && (
            <Button variant="outline" onClick={edit}>
              <ArrowLeft aria-hidden="true" />
              Edit filters
            </Button>
          )}
          <div className="min-w-36 flex-1 sm:w-44">
            <CollectionSelect
              label="Sort products"
              value={sort}
              onChange={setSort}
              options={sortOptions}
            />
          </div>
        </div>
      </header>
      <div
        className="flex flex-wrap gap-1.5 empty:hidden"
        role="group"
        aria-label="Applied filters"
      >
        {filterChips(applied, catalog).map((chip) => (
          <Badge key={chip.group + chip.label} variant="secondary" radius="full">
            {chip.label}
          </Badge>
        ))}
      </div>
      {matches.length === 0 && (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          No products match these filters. Try a wider price range or remove a filter.
        </p>
      )}
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map((product) => {
          const name = product.name + " · " + product.color;
          return (
            <article key={name} aria-label={name} className="flex min-w-0 flex-col gap-2">
              <div className="relative aspect-[5/6] overflow-hidden rounded-xl bg-muted">
                <img
                  loading="lazy"
                  src={productImage(product)}
                  alt={product.color + " " + product.name}
                  className="size-full object-cover"
                />
                <ProductWish name={name} className="absolute top-3 right-3" />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {product.brand} · {product.material} · {product.department}
              </p>
              <h3 className="font-semibold tracking-tight">{name}</h3>
              <RatingStars rating={product.rating} />
              <ProductPrice price={product.price} old={product.previous} />
              <Purchase key={applied.size.join("-")} product={product} filters={applied} />
            </article>
          );
        })}
      </div>
    </section>
  );
});
