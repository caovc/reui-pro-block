import { invoiceDateIsValid, invoiceMoney } from "./grid-advanced-invoice-manager-model.ts";

export const parcelProducts = [
  {
    name: "Birch Track Runner",
    sku: "BT-6401",
    color: "Beige",
    tone: "#cfbda1",
    price: 17600,
    weight: "1.2",
  },
  {
    name: "Canyon Sprint Trainer",
    sku: "CA-0572",
    color: "Red",
    tone: "#be493a",
    price: 14400,
    weight: "0.9",
  },
];
export const parcel = {
  order: "SO-OR-4362",
  customer: "Morgan Lane",
  pickup: "104 Workshop Way, Portland, OR 97201",
  destination: "220 Alder Street",
  city: "Forest Grove, OR 97116",
  tracking: "BL-OR-4362-17",
  placed: "21 Oct, 2026",
  shipDay: "2026-10-22",
};
export const parcelTypes = ["Small Box", "Medium Box", "Large Box", "Padded Envelope", "Tube"];
export const carrierBoxes = [
  { name: "Birch Flat Small", weight: 2, price: 1400 },
  { name: "Birch Flat Medium", weight: 5, price: 1900 },
  { name: "Birch Flat Large", weight: 20, price: 2600 },
];
export const dimensions = ["length", "width", "height"] as const;
export const usd = (v: number) => invoiceMoney(v, "USD", true);

export type Pack = {
  name: string;
  type: string;
  unit: string;
  length: string;
  width: string;
  height: string;
  weight: string;
  save: boolean;
  carrier: boolean;
  box: string;
};

export const firstPackage: Pack = {
  name: "Morgan Lane – Medium Box",
  type: "Medium Box",
  unit: "cm",
  length: "48",
  width: "36",
  height: "20",
  weight: "2.1",
  save: true,
  carrier: false,
  box: "",
};

export type Contents = { quantity: number[]; weights: string[] };
export function firstContents(): Contents {
  return { quantity: parcelProducts.map(() => 1), weights: parcelProducts.map((p) => p.weight) };
}

function scale(value: string) {
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(value) || Number(value) <= 0) return 0;
  return Math.round(Number(value) * 100);
}
export function weigh(contents: Contents) {
  return contents.weights.reduce((sum, raw, i) => sum + scale(raw) * contents.quantity[i], 0);
}
export function itemIssue(values: Contents) {
  if (values.quantity.some((n) => !Number.isInteger(n) || n < 1 || n > 99))
    return "Use quantities from 1 to 99.";
  if (values.weights.some((v) => !scale(v)))
    return "Enter each weight in kg with up to two decimal places.";
  if (weigh(values) > 3000) return "Items exceed the 30 kg limit.";
  return "";
}
export function orderSummary(values: Contents) {
  const subtotal = parcelProducts.reduce((s, p, i) => s + p.price * values.quantity[i], 0);
  const tax = Math.round(subtotal / 16);
  const shipping = 1000;
  return {
    subtotal,
    shipping,
    tax,
    total: subtotal + tax + shipping,
    items: values.quantity.reduce((a, b) => a + b, 0),
  };
}
export function updateUnit(pack: Pack, unit: string) {
  if (unit === pack.unit) return pack;
  const next = { ...pack, unit };
  for (const key of dimensions) {
    if (scale(pack[key]))
      next[key] = String(
        Number((Number(pack[key]) * (unit === "in" ? 1 / 2.54 : 2.54)).toFixed(2)),
      );
  }
  return next;
}

export function packageQuote(pack: Pack, items: Contents) {
  const weight = weigh(items);
  const box = carrierBoxes.find((b) => b.name === pack.box);
  const gross = scale(pack.weight);
  const cm = dimensions.map((k) => (scale(pack[k]) / 100) * (pack.unit === "in" ? 2.54 : 1));
  let issue = itemIssue(items);
  if (!issue && pack.carrier) {
    if (!box) issue = "Choose a carrier box.";
    else if (weight > box.weight * 100) issue = "Items exceed the carrier box limit.";
  } else if (!issue) {
    if (!pack.name.trim()) issue = "Enter a package name.";
    else if (!gross || gross < weight)
      issue = "Total weight must include all items (" + weight / 100 + " kg).";
    else if (gross > 3000) issue = "Total weight cannot exceed 30 kg.";
    else if (cm.some((n) => n <= 0 || n > 200.01))
      issue = "Enter dimensions above 0 and up to 200 cm.";
  }
  // Rates are local sample values. A box over 7 volumetric kg incurs a surcharge.
  const volumetric = (cm[0] * cm[1] * cm[2]) / 5000;
  const subtotal = pack.carrier
    ? (box?.price ?? 1900)
    : 1900 + 200 * Math.ceil(Math.max(0, gross / 100 - 3, volumetric - 7));
  const fee = 399;
  return {
    issue,
    subtotal,
    fee,
    total: subtotal + fee,
    weight: (pack.carrier ? weight : gross) / 100,
  };
}
export function shippingIssue(pack: Pack, items: Contents, day: string) {
  return (
    packageQuote(pack, items).issue ||
    (!invoiceDateIsValid(day) || day < parcel.shipDay
      ? "Choose a shipping date on or after 22 Oct, 2026."
      : "")
  );
}
export function shippingLabel(values: Contents, day: string, pack?: Pack) {
  const quote = pack ? packageQuote(pack, values) : null;
  return [
    "BRICKLANE   /   SHIPPING LABEL   /   DEMO ONLY",
    "Order " + parcel.order + "   |   Tracking " + parcel.tracking,
    "Ship on " + day + "   |   Birch Express",
    "",
    "From: " + parcel.pickup,
    "To: " + parcel.customer + "   /   " + parcel.destination + ", " + parcel.city,
    "",
    ...parcelProducts.map(
      (p, i) =>
        p.sku +
        "  " +
        p.name +
        " x " +
        values.quantity[i] +
        "  /  " +
        values.weights[i] +
        " kg each",
    ),
    ...(pack
      ? [
          pack.carrier ? pack.box : pack.name.trim() + " / " + pack.type,
          ...(pack.carrier ? [] : [dimensions.map((k) => pack[k]).join(" x ") + " " + pack.unit]),
        ]
      : []),
    "Weight: " + (quote?.weight ?? weigh(values) / 100) + " kg",
    quote ? "Label fee: " + usd(quote.total) : "Order total: " + usd(orderSummary(values).total),
    "Preview only. No shipment was booked.",
  ].join("\n");
}
