export type OptionValue = {
  id: string;
  label: string;
  handle: string;
  note: string;
  color: string;
};
export type OptionGroup = { id: string; name: string; swatches: boolean; values: OptionValue[] };
export type Variant = {
  id: string;
  choices: Record<string, string>;
  // An empty editor and an inherited value have different meanings.
  sku?: string;
  price?: string;
  barcode: string;
  stock: string;
  image?: string;
};

export function optionValue(id: string, label = "", color = "#78716c", note = ""): OptionValue {
  return { id, label, handle: slug(label), note, color };
}
export function slug(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const options: OptionGroup[] = [
  {
    id: "color",
    name: "Color",
    swatches: true,
    values: [
      optionValue("clay", "Clay", "#ab624c", "Red earth"),
      optionValue("sand", "Sand", "#cdb895", "Soft oat"),
      optionValue("graphite", "Graphite", "#474b50", "Smoky grey"),
    ],
  },
  {
    id: "size",
    name: "Size",
    swatches: false,
    values: ["7", "8", "9", "10"].map((size) => optionValue(size, size)),
  },
  {
    id: "width",
    name: "Width",
    swatches: false,
    values: [optionValue("standard", "Standard"), optionValue("wide", "Wide")],
  },
];

const variants: Variant[] = [
  ["clay", "8", "standard", "12"],
  ["clay", "9", "standard", "10"],
  ["sand", "8", "standard", "8"],
  ["graphite", "10", "wide", "4"],
].map(([color, size, width, stock], index) => ({
  id: "row" + index,
  choices: { color, size, width },
  barcode: "02026001120" + index,
  stock,
}));

export const sampleProduct = {
  name: "Drift Knit Runner",
  handle: "drift-knit-runner",
  vendor: "Birch Athletic",
  status: "Draft",
  kind: "Footwear",
  collection: "Spring Essentials",
  description:
    "A daily running shoe with a flexible knit collar, cushioned heel and lightweight rubber sole.",
  fulfillment: "Warehouse stock",
  primary: "clay",
  imageRule: "Match images by first option",
  alt: "Drift knit trainer in a warm red clay finish.",
  policy: "Require all options",
  prefix: "DKR",
  options,
  price: "128",
  compare: "148",
  cost: "54",
  currency: "USD",
  tax: "Footwear",
  shipping: "Standard footwear",
  track: true,
  continueSelling: false,
  publish: true,
  variants,
};

export type Product = typeof sampleProduct;
export type ProductProps = { product: Product; update: (changes: Partial<Product>) => void };

export function firstVariant(product: Product, id: string): Variant {
  return {
    id,
    choices: Object.fromEntries(
      product.options.map((group) => [group.id, group.values[0]?.id ?? ""]),
    ),
    barcode: "",
    stock: "0",
  };
}

export function sku(product: Product, variant: Variant) {
  return (
    variant.sku ??
    [
      product.prefix.trim(),
      ...product.options.map(
        (group) =>
          group.values.find((value) => value.id === variant.choices[group.id])?.handle.trim() ||
          "any",
      ),
    ]
      .join("-")
      .toUpperCase()
  );
}

export function variantImage(product: Product, variant: Variant, images: string[]) {
  if (variant.image && images.includes(variant.image)) return variant.image;
  const first = product.options[0];
  if (first && product.imageRule === "Match images by first option") {
    const index = first.values.findIndex((value) => value.id === variant.choices[first.id]);
    if (images[index]) return images[index];
  }
  return images.includes(product.primary) ? product.primary : images[0];
}

// Keep the same option IDs across renames and edits. Removing a mapped value
// requires an explicit replacement instead of silently reassigning inventory.
export function remapOptions(product: Product, options: OptionGroup[]) {
  return {
    options,
    variants: product.variants.map((row) => ({
      ...row,
      choices: Object.fromEntries(
        options.map((group) => {
          const previous = row.choices[group.id];
          return [
            group.id,
            previous === undefined
              ? (group.values[0]?.id ?? "")
              : group.values.some((v) => v.id === previous)
                ? previous
                : "",
          ];
        }),
      ),
    })),
  };
}

export function money(value: string) {
  return /^\d{1,12}(?:\.\d{1,2})?$/.test(value.trim());
}
const normalize = (text: string) => text.trim().toUpperCase();

export function variantError(product: Product, row: Variant) {
  const others = product.variants.filter((candidate) => candidate.id !== row.id);
  for (const group of product.options) {
    const selected = row.choices[group.id];
    if (
      (selected || product.policy === "Require all options") &&
      !group.values.some((v) => v.id === selected)
    )
      return "Choose a value for " + group.name + ".";
  }
  if (
    others.some((other) =>
      product.options.every(
        (group) => (row.choices[group.id] || "") === (other.choices[group.id] || ""),
      ),
    )
  )
    return "This option combination already exists.";
  const code = normalize(sku(product, row));
  if (!code) return "Enter a SKU.";
  if (others.some((other) => normalize(sku(product, other)) === code))
    return "Each variant needs a unique SKU.";
  if (
    row.barcode.trim() &&
    others.some((other) => normalize(row.barcode) === normalize(other.barcode))
  )
    return "Use a different barcode for each variant.";
  if (product.track && !/^\d{1,10}$/.test(row.stock.trim()))
    return "Stock must be a non-negative whole number.";
  if (!money(row.price ?? product.price)) return "Enter a valid variant price.";
}

function invalidOptions(product: Product) {
  if (!product.prefix.trim()) return "Enter a SKU prefix.";
  for (const group of product.options) {
    const labels = new Set<string>();
    const handles = new Set<string>();
    if (!group.values.length) return "Add at least one value for " + group.name + ".";
    for (const value of group.values) {
      const label = normalize(value.label);
      const handle = normalize(value.handle);
      if (!label || !handle) return "Enter a label and handle for every " + group.name + " value.";
      if (labels.has(label) || handles.has(handle))
        return group.name + " values need distinct labels and handles.";
      labels.add(label);
      handles.add(handle);
    }
  }
}

export function productError(product: Product, through: number) {
  if (!product.name.trim()) return { step: 1, message: "Enter a product name." };
  if (through >= 3) {
    const message = invalidOptions(product);
    if (message) return { step: 3, message };
  }
  if (through >= 4) {
    if (!money(product.price))
      return { step: 4, message: "Enter a non-negative price with at most two decimal places." };
    if (
      product.compare.trim() &&
      (!money(product.compare) || Number(product.compare) < Number(product.price))
    )
      return { step: 4, message: "Compare at must be at least the product price." };
    if (product.cost.trim() && !money(product.cost))
      return { step: 4, message: "Enter a valid cost." };
  }
  if (through >= 5) {
    if (!product.variants.length) return { step: 5, message: "Add at least one variant." };
    for (const [index, row] of product.variants.entries()) {
      const message = variantError(product, row);
      if (message) return { step: 5, message: "Row " + (index + 1) + " · " + message };
    }
  }
}
