import { money, sampleProduct } from "./wizard-product-model.ts";

export const categories = ["Footwear", "Apparel", "Accessories", "Equipment", "Digital goods"];
export const collectionNames = [
  "New Arrivals",
  "Running",
  "All Seasons",
  "Everyday",
  "Trail Gear",
  "Studio Favorites",
];
export const kinds = [
  ["Physical Product", "Ship a stocked item from a fulfillment location."],
  ["Digital Download", "Deliver files or a license after payment."],
  ["Service", "Offer an appointment or managed service."],
] as const;
export const statuses = ["Draft", "Active", "Archived"];
export const fulfillmentChoices = [
  "Warehouse",
  "Store pickup",
  "Third-party shipping",
  "Digital delivery",
  "Appointment",
];

export const initialProduct = {
  name: sampleProduct.name,
  description: sampleProduct.description,
  category: sampleProduct.kind,
  kind: "Physical Product",
  price: sampleProduct.price + ".00",
  compare: sampleProduct.compare + ".00",
  sku: sampleProduct.prefix + "-412-CL",
  quantity: "124",
  track: sampleProduct.track,
  tax: true,
  fulfillment: "Warehouse",
  collections: collectionNames.slice(0, 3),
  status: sampleProduct.status,
};
export type Listing = typeof initialProduct;

export function listingErrors(draft: Listing) {
  const errors: Partial<Record<keyof Listing, string>> = {};
  if (!draft.name.trim()) errors.name = "Enter a product name.";
  if (!money(draft.price)) errors.price = "Use a nonnegative price with up to two decimals.";
  if (draft.compare.trim()) {
    if (!money(draft.compare)) errors.compare = "Enter a valid comparison price.";
    else if (money(draft.price) && Number(draft.compare) < Number(draft.price))
      errors.compare = "Compare At cannot be lower than Price.";
  }
  if (!draft.sku.trim()) errors.sku = "Enter a SKU.";
  if (draft.track && !/^\d{1,9}$/.test(draft.quantity.trim())) {
    errors.quantity = "Enter a whole quantity from 0 to 999999999.";
  }
  return errors;
}

export function listingSummary(draft: Listing, count: number) {
  const collections = draft.collections.length;
  return (
    count +
    " media · " +
    draft.category +
    " · " +
    collections +
    (collections === 1 ? " collection" : " collections")
  );
}

export function listingReceipt(draft: Listing, count: number) {
  return (
    "Local product created for " +
    draft.name.trim() +
    " · " +
    draft.status +
    " · $" +
    Number(draft.price).toFixed(2) +
    " · " +
    listingSummary(draft, count)
  );
}
