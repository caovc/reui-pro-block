export const priceLimit = 240;
export const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
export const departments = ["All", "Women", "Men", "Kids"];
export const colors = {
  Black: "#191919",
  Ivory: "#f4f1e8",
  Beige: "#d6c5a9",
  Olive: "#6d7845",
  Navy: "#18344e",
  Rust: "#af5430",
};
export const materials = ["Cotton", "Linen", "Wool", "Cashmere", "Leather", "Recycled fibers"];
export const brands = ["Northline", "Aster Goods", "Field Supply", "Maven & Co."];
const sharedCategories = ["Outerwear", "Knitwear", "Tops", "Bottoms"];
export const categories = {
  core: [...sharedCategories, "Shoes", "Bags"],
  extended: [...sharedCategories, "Dresses", "Footwear"],
};

export type Catalog = keyof typeof categories;
export type Color = keyof typeof colors;
export type FacetDraft = {
  department: string;
  category: string[];
  price: [number, number];
  color: string[];
  size: string[];
  material: string[];
  brand: string[];
  rating: number;
  inStock: boolean;
  onSale: boolean;
};
export const sectionTitles = {
  department: "Department",
  category: "Category",
  price: "Price",
  color: "Color",
  size: "Size",
  material: "Material",
  brand: "Brand",
  rating: "Rating",
  quick: "Quick filters",
};
export type Section = keyof typeof sectionTitles;
export type CheckList = "category" | "brand" | "material";
export type Product = {
  name: string;
  category: string;
  department: string;
  color: Color;
  sizes: string[];
  brand: string;
  material: string;
  price: number;
  previous?: number;
  rating: number;
  available: boolean;
};

export function clearFacets(): FacetDraft {
  return {
    department: "All",
    category: [],
    brand: [],
    material: [],
    price: [0, priceLimit],
    color: [],
    size: [],
    rating: 0,
    inStock: false,
    onSale: false,
  };
}

export function sampleFacets(catalog: Catalog): FacetDraft {
  return {
    ...clearFacets(),
    category: ["Outerwear"],
    brand: ["Northline"],
    price: [40, 180],
    color: ["Black"],
    ...(catalog === "extended"
      ? { department: "Women", material: ["Cotton"], rating: 4, inStock: true }
      : {}),
  };
}

export function priceLabel([min, max]: FacetDraft["price"], joiner = " - ") {
  return "$" + min + joiner + "$" + max;
}

export function toggleOption(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

type Chip = { group: Section; label: string; color?: Color; remove: Partial<FacetDraft> };
export function filterChips(draft: FacetDraft, catalog: Catalog, joiner?: string): Chip[] {
  const chips: Chip[] = [];
  if (draft.department !== "All")
    chips.push({ group: "department", label: draft.department, remove: { department: "All" } });
  const add = (field: CheckList | "color" | "size") => {
    for (const value of draft[field]) {
      chips.push({
        group: field,
        label: field === "size" ? "Size " + value : value,
        color: field === "color" ? (value as Color) : undefined,
        remove: { [field]: toggleOption(draft[field], value) },
      });
    }
  };
  add("category");
  if (catalog === "core") add("brand");
  add("material");
  add("color");
  add("size");
  if (catalog === "extended") add("brand");
  if (draft.rating)
    chips.push({ group: "rating", label: draft.rating + "★ & up", remove: { rating: 0 } });
  if (draft.price[0] !== 0 || draft.price[1] !== priceLimit)
    chips.push({
      group: "price",
      label: priceLabel(draft.price, joiner),
      remove: { price: [0, priceLimit] },
    });
  if (draft.inStock) chips.push({ group: "quick", label: "In stock", remove: { inStock: false } });
  if (draft.onSale) chips.push({ group: "quick", label: "On sale", remove: { onSale: false } });
  return chips;
}

function includes(values: string[], value: string) {
  return values.length === 0 || values.includes(value);
}

// Every product represents a single fabric/color combination with its own size run.
// A size available only in another color must never leak through a combined query.
export function matchesProduct(item: Product, draft: FacetDraft) {
  return (
    (draft.department === "All" || draft.department === item.department) &&
    includes(draft.category, item.category) &&
    includes(draft.material, item.material) &&
    includes(draft.brand, item.brand) &&
    includes(draft.color, item.color) &&
    (!draft.size.length || item.sizes.some((size) => draft.size.includes(size))) &&
    item.price >= draft.price[0] &&
    item.price <= draft.price[1] &&
    item.rating >= draft.rating &&
    (!draft.inStock || item.available) &&
    (!draft.onSale || (item.previous !== undefined && item.price < item.previous))
  );
}

// Ignore only the group being recounted, so sibling choices remain explorable.
export function optionCounts(products: Product[], draft: FacetDraft, field: CheckList) {
  const rest = { ...draft, [field]: [] };
  const counts = new Map<string, number>();
  for (const item of products) {
    if (!matchesProduct(item, rest)) continue;
    const value = item[field];
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

export function matchingProducts(products: Product[], draft: FacetDraft, sort = "featured") {
  const results = products.filter((item) => matchesProduct(item, draft));
  if (sort === "low") results.sort((a, b) => a.price - b.price);
  if (sort === "high") results.sort((a, b) => b.price - a.price);
  if (sort === "rating") results.sort((a, b) => b.rating - a.rating);
  return results;
}
