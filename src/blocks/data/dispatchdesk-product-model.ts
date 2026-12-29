export type Runner = {
  name: string;
  description: string;
  live: boolean;
};

export const runner: Runner = {
  name: "Birch Track Lightweight Runner",
  description: "Breathable mesh, a soft heel and a flexible sole for early runs and long walks.",
  live: true,
};

export const tones = { White: "#dfdcd5", Black: "#253247", Red: "#bd4433" };
export type Variant = {
  size: number;
  color: keyof typeof tones;
  price: number;
  stock: number;
  available: boolean;
};
export const variants: Variant[] = [
  { size: 40, color: "White", price: 9600, available: true, stock: 24 },
  { size: 39, color: "White", price: 9600, available: true, stock: 18 },
  { size: 42, color: "Black", price: 9600, available: true, stock: 12 },
  { size: 41, color: "White", price: 9600, available: false, stock: 30 },
  { size: 44, color: "Red", price: 9600, available: true, stock: 27 },
  { size: 43, color: "Black", price: 9600, available: false, stock: 15 },
];
export const variantName = (row: Variant) => "EU " + row.size + " " + row.color;

export function variantDraft(row: Variant) {
  return {
    ...row,
    size: String(row.size),
    price: (row.price / 100).toFixed(2),
    stock: String(row.stock),
  };
}

export function checkVariant(
  rows: Variant[],
  index: number,
  draft: ReturnType<typeof variantDraft>,
): { error: string } | { variants: Variant[] } {
  const size = Number(draft.size);
  if (!Number.isInteger(size) || size < 39 || size > 45)
    return { error: "Choose a whole EU size from 39 to 45." };
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(draft.price) || Number(draft.price) <= 0)
    return { error: "Enter a positive price with up to two decimal places." };
  if (!/^\d{1,5}$/.test(draft.stock))
    return { error: "Enter a whole stock count from 0 to 99,999." };
  if (rows.some((v, i) => i !== index && v.color === draft.color && v.size === size))
    return { error: "This size and color already exist." };
  const stock = Number(draft.stock);
  const next = {
    size,
    color: draft.color,
    price: Math.round(Number(draft.price) * 100),
    stock,
    available: draft.available && stock > 0,
  };
  return {
    variants:
      index === rows.length ? [...rows, next] : rows.map((v, i) => (i === index ? next : v)),
  };
}

export function productTotals(rows: Variant[]) {
  const count = rows.reduce((n, v) => n + v.stock, 0);
  const offered = rows.filter((row) => row.available && row.stock > 0);
  return {
    count,
    offered,
    delta: count - 97,
    status: count === 0 ? "Out of Stock" : offered.length ? "In Stock" : "On Hold",
  };
}
