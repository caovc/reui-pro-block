import {
  merchantAsOf,
  receiveMerchantStock,
  recordMerchantInbound,
  type MerchantInventoryBook,
  type MerchantReceiptChannel,
  type MerchantSku,
  type MerchantStockLine,
} from "./merchant-inventory-model.ts";

export type MerchantOrderStatus =
  | "draft"
  | "ordered"
  | "confirmed"
  | "partial"
  | "received"
  | "cancelled";
export type MerchantOrderLine = MerchantStockLine & {
  id: string;
  receivedUnits: number;
};
export type MerchantOrderEvent = {
  id: string;
  at: string;
  label: string;
};
export type MerchantOrder = {
  id: string;
  number: string;
  supplierId: string;
  description: string;
  buyerId: string;
  deliveryTo: string;
  createdAt: string;
  sentAt: string | null;
  expectedAt: string;
  status: MerchantOrderStatus;
  lines: MerchantOrderLine[];
  amountCents: number;
  budgetCents: number;
  notes: string;
  channel: MerchantReceiptChannel;
  inboundId: string;
  events: MerchantOrderEvent[];
};
export type MerchantBuyingBundle = { book: MerchantInventoryBook; orders: MerchantOrder[] };
export type MerchantOrderDraft = {
  supplierId: string;
  description: string;
  buyerId: string;
  deliveryTo: string;
  sendOn: string;
  leadDays: number;
  lines: MerchantStockLine[];
  amountCents?: number;
  notes: string;
};
export type MerchantCreateOrderRequest = {
  id: string;
  createdAt: string;
  status: "draft" | "ordered";
  draft: MerchantOrderDraft;
};
export const merchantOrderLabels: Record<MerchantOrderStatus, string> = {
  draft: "Draft",
  ordered: "Sent",
  confirmed: "Confirmed",
  partial: "Part received",
  received: "Received",
  cancelled: "Cancelled",
};
export const merchantOrderMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
export const merchantOrderDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(value),
  );

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
function whole(value: number, label: string, positive = false) {
  if (!Number.isSafeInteger(value) || value < (positive ? 1 : 0) || value > 1_000_000_000)
    throw new Error(`${label} must be ${positive ? "a positive" : "a non-negative"} whole number.`);
  return value;
}
function date(value: string) {
  if (!Number.isFinite(Date.parse(value))) throw new Error("Choose a valid order date.");
  return value;
}
export function shiftMerchantDate(value: string, days: number) {
  date(value);
  return new Date(Date.parse(value) + days * 86400000).toISOString();
}
export function merchantOrderAmount(lines: MerchantStockLine[]) {
  const amount = sum(lines.map((line) => line.units * line.unitCostCents));
  return whole(amount, "Order total");
}
export function merchantOrderReceived(order: MerchantOrder) {
  return order.lines.length
    ? sum(order.lines.map((line) => line.receivedUnits * line.unitCostCents))
    : order.status === "received"
      ? order.amountCents
      : 0;
}
export function merchantOrderOutstanding(order: MerchantOrder) {
  return order.status === "cancelled" ? 0 : order.amountCents - merchantOrderReceived(order);
}
export function merchantOrderGroup(order: MerchantOrder): "Needs You" | "Waiting" | "Completed" {
  return order.status === "received" || order.status === "cancelled"
    ? "Completed"
    : order.status === "draft" || Date.parse(order.expectedAt) < Date.parse(merchantAsOf)
      ? "Needs You"
      : "Waiting";
}

function validateLines(book: MerchantInventoryBook, lines: MerchantStockLine[]) {
  const seen = new Set<string>();
  for (const line of lines) {
    if (!book.skus.some((sku) => sku.id === line.skuId)) throw new Error("Choose an existing SKU.");
    if (seen.has(line.skuId)) throw new Error("Add each SKU only once.");
    seen.add(line.skuId);
    whole(line.units, "Quantity", true);
    whole(line.unitCostCents, "Unit cost");
  }
  merchantOrderAmount(lines);
}

/** Existing inbound batches are adopted, not duplicated during Shell initialization. */
export function createMerchantOrders(book: MerchantInventoryBook): MerchantOrder[] {
  const orders: MerchantOrder[] = [];
  const expected = book.receipts.filter((receipt) => receipt.status === "expected");
  for (const receipt of expected) {
    const sku = book.skus.find((item) => item.id === receipt.skuId);
    if (!sku) continue;
    const id = `initial-${receipt.id}`;
    const amountCents = receipt.units * receipt.unitCostCents;
    orders.push({
      id,
      number: `PO-${2301 + orders.length}`,
      supplierId: sku.supplierId,
      description: `${sku.name} replenishment`,
      buyerId: sku.buyerId,
      deliveryTo: receipt.channel === "dc" ? "East DC" : "Central DC",
      createdAt: shiftMerchantDate(merchantAsOf, -7),
      sentAt: shiftMerchantDate(merchantAsOf, -7),
      expectedAt: receipt.expectedAt,
      status: "confirmed",
      lines: [{ ...receipt, id: `${id}:${sku.id}`, receivedUnits: 0 }],
      amountCents,
      budgetCents: amountCents,
      notes: "",
      channel: receipt.channel,
      inboundId: receipt.batchId,
      events: [
        {
          id: `${id}:sent`,
          at: shiftMerchantDate(merchantAsOf, -7),
          label: "Supplier confirmed delivery",
        },
      ],
    });
  }
  for (const [index, sku] of book.skus
    .filter((item) => item.onHand <= item.reorderPoint)
    .slice(0, 5)
    .entries()) {
    const units = Math.max(1, Math.ceil(sku.dailyDemand * 30));
    const id = `initial-draft-${index + 1}`;
    const amountCents = units * sku.unitCostCents;
    orders.push({
      id,
      number: `PO-${2301 + orders.length}`,
      supplierId: sku.supplierId,
      description: `${sku.name} seasonal stock`,
      buyerId: sku.buyerId,
      deliveryTo: "Central DC",
      createdAt: shiftMerchantDate(merchantAsOf, -2),
      sentAt: null,
      expectedAt: shiftMerchantDate(merchantAsOf, 14),
      status: "draft",
      lines: [
        {
          id: `${id}:${sku.id}`,
          skuId: sku.id,
          units,
          unitCostCents: sku.unitCostCents,
          receivedUnits: 0,
        },
      ],
      amountCents,
      budgetCents: amountCents,
      notes: "Review the planned quantity before sending.",
      channel: "vendor",
      inboundId: `po:${id}`,
      events: [{ id: `${id}:draft`, at: merchantAsOf, label: "Replenishment draft prepared" }],
    });
  }
  return orders;
}

export function syncMerchantOrderInbound(
  book: MerchantInventoryBook,
  orders: MerchantOrder[],
  previousOrders: MerchantOrder[] = orders,
) {
  let next = book;
  const ids = new Set([
    ...previousOrders.map((order) => order.id),
    ...orders.map((order) => order.id),
  ]);
  for (const id of ids) {
    const order = orders.find((item) => item.id === id);
    const old = previousOrders.find((item) => item.id === id);
    const active = order && ["ordered", "confirmed", "partial"].includes(order.status);
    next = recordMerchantInbound(next, {
      id: order?.inboundId ?? old!.inboundId,
      expectedAt: order?.expectedAt ?? old!.expectedAt,
      source: `PO ${order?.number ?? old!.number}`,
      channel: order?.channel ?? old!.channel,
      destination: order?.deliveryTo ?? old!.deliveryTo,
      lines: active
        ? order.lines.map((line) => ({
            skuId: line.skuId,
            units: line.units - line.receivedUnits,
            unitCostCents: line.unitCostCents,
          }))
        : [],
    });
  }
  return next;
}

export function createMerchantPurchaseOrders(
  book: MerchantInventoryBook,
  orders: MerchantOrder[],
  request: MerchantCreateOrderRequest,
): MerchantOrder[] {
  if (!request.id.trim()) throw new Error("An order reference is required.");
  if (orders.some((order) => order.id.startsWith(`${request.id}:`))) return orders;
  date(request.createdAt);
  date(request.draft.sendOn);
  whole(request.draft.leadDays, "Lead time", true);
  if (request.draft.leadDays > 365) throw new Error("Lead time must be within a year.");
  if (!request.draft.description.trim()) throw new Error("Enter an order description.");
  if (!book.buyers.some((buyer) => buyer.id === request.draft.buyerId))
    throw new Error("Choose a buyer.");
  validateLines(book, request.draft.lines);
  const split = request.draft.supplierId === "split";
  if (split && !request.draft.lines.length)
    throw new Error("Choose at least one SKU to split by supplier.");
  if (!split && !book.suppliers.some((supplier) => supplier.id === request.draft.supplierId))
    throw new Error("Choose a supplier.");
  const groups = new Map<string, MerchantStockLine[]>();
  for (const line of request.draft.lines) {
    const supplierId = book.skus.find((sku) => sku.id === line.skuId)!.supplierId;
    if (!split && supplierId !== request.draft.supplierId)
      throw new Error("Each SKU must belong to the chosen supplier.");
    groups.set(supplierId, [...(groups.get(supplierId) ?? []), line]);
  }
  if (!groups.size) groups.set(request.draft.supplierId, []);
  const start =
    Math.max(2300, ...orders.map((order) => Number(order.number.replace(/^PO-/, "")) || 0)) + 1;
  const created = [...groups].map(([supplierId, lines], index): MerchantOrder => {
    const id = `${request.id}:${index + 1}`;
    const amountCents = lines.length
      ? merchantOrderAmount(lines)
      : whole(request.draft.amountCents ?? 0, "Amount", true);
    return {
      id,
      number: `PO-${start + index}`,
      supplierId,
      description: request.draft.description.trim(),
      buyerId: request.draft.buyerId,
      deliveryTo: request.draft.deliveryTo,
      createdAt: request.createdAt,
      sentAt: request.status === "ordered" ? request.createdAt : null,
      expectedAt: shiftMerchantDate(request.draft.sendOn, request.draft.leadDays),
      status: request.status,
      lines: lines.map((line) => ({ ...line, id: `${id}:${line.skuId}`, receivedUnits: 0 })),
      amountCents,
      budgetCents: amountCents,
      notes: request.draft.notes.trim(),
      channel: "vendor",
      inboundId: `po:${id}`,
      events: [
        {
          id: `${id}:created`,
          at: request.createdAt,
          label: request.status === "draft" ? "Draft saved" : "Order sent in this local workspace",
        },
      ],
    };
  });
  return [...created, ...orders];
}

export function createMerchantReorderDraft(
  book: MerchantInventoryBook,
  orders: MerchantOrder[],
  sku: MerchantSku,
  units: number,
  createdAt: string,
) {
  const current = book.skus.find((item) => item.id === sku.id);
  if (!current) throw new Error("The SKU no longer exists.");
  return createMerchantPurchaseOrders(book, orders, {
    id: `reorder-${sku.id}-${createdAt}`,
    createdAt,
    status: "draft",
    draft: {
      supplierId: current.supplierId,
      description: `${current.name} replenishment`,
      buyerId: current.buyerId,
      deliveryTo: "Central DC",
      sendOn: createdAt,
      leadDays: 14,
      lines: [{ skuId: current.id, units, unitCostCents: current.unitCostCents }],
      notes: "Prepared from the SKU replenishment setting.",
    },
  });
}

export function createMerchantOrderTransaction(
  state: MerchantBuyingBundle,
  request: MerchantCreateOrderRequest,
): MerchantBuyingBundle {
  const orders = createMerchantPurchaseOrders(state.book, state.orders, request);
  return orders === state.orders
    ? state
    : { orders, book: syncMerchantOrderInbound(state.book, orders, state.orders) };
}

export function saveMerchantOrder(
  state: MerchantBuyingBundle,
  id: string,
  patch: Pick<
    MerchantOrder,
    "description" | "buyerId" | "expectedAt" | "notes" | "lines" | "amountCents"
  >,
): MerchantBuyingBundle {
  const order = state.orders.find((item) => item.id === id);
  if (!order || ["received", "cancelled"].includes(order.status))
    throw new Error("This order is closed.");
  if (!patch.description.trim()) throw new Error("Enter an order description.");
  date(patch.expectedAt);
  if (!state.book.buyers.some((buyer) => buyer.id === patch.buyerId))
    throw new Error("Choose a buyer.");
  validateLines(state.book, patch.lines);
  for (const old of order.lines) {
    const line = patch.lines.find((item) => item.skuId === old.skuId);
    if (old.receivedUnits > 0 && (!line || line.units < old.receivedUnits))
      throw new Error("An order cannot remove units already received.");
    if (old.receivedUnits > 0 && line?.unitCostCents !== old.unitCostCents)
      throw new Error("The cost of units already received cannot be changed.");
  }
  const lines = patch.lines.map((line) => {
    if (state.book.skus.find((sku) => sku.id === line.skuId)!.supplierId !== order.supplierId)
      throw new Error("Each SKU must belong to this order's supplier.");
    return {
      ...line,
      receivedUnits: order.lines.find((old) => old.skuId === line.skuId)?.receivedUnits ?? 0,
    };
  });
  const amountCents = lines.length
    ? merchantOrderAmount(lines)
    : whole(patch.amountCents, "Amount", true);
  const orders = state.orders.map((item) =>
    item.id === id ? { ...item, ...patch, lines, amountCents } : item,
  );
  return { orders, book: syncMerchantOrderInbound(state.book, orders, state.orders) };
}

export function transitionMerchantOrder(
  state: MerchantBuyingBundle,
  id: string,
  action: "send" | "confirm" | "cancel",
  at: string,
): MerchantBuyingBundle {
  date(at);
  const order = state.orders.find((item) => item.id === id);
  if (!order || ["received", "cancelled"].includes(order.status))
    throw new Error("This order is closed.");
  if (action === "send" && order.status !== "draft") throw new Error("Only a draft can be sent.");
  if (action === "confirm" && order.status !== "ordered")
    throw new Error("Only a sent order can be confirmed.");
  const status = action === "send" ? "ordered" : action === "confirm" ? "confirmed" : "cancelled";
  const orders = state.orders.map((item): MerchantOrder =>
    item.id === id
      ? {
          ...item,
          status,
          sentAt: action === "send" ? at : item.sentAt,
          events: [
            ...item.events,
            {
              id: `${id}:${action}:${at}`,
              at,
              label:
                action === "send"
                  ? "Order sent in this local workspace"
                  : action === "confirm"
                    ? "Delivery confirmed"
                    : "Remaining order cancelled",
            },
          ],
        }
      : item,
  );
  return { orders, book: syncMerchantOrderInbound(state.book, orders, state.orders) };
}

export function receiveMerchantOrder(
  state: MerchantBuyingBundle,
  input: {
    orderId: string;
    receiptId: string;
    receivedAt: string;
    lines: { skuId: string; units: number }[];
  },
): MerchantBuyingBundle {
  const order = state.orders.find((item) => item.id === input.orderId);
  if (!order) throw new Error("The order no longer exists.");
  const receiptId = `po:${order.id}:receipt:${input.receiptId}`;
  if (order.events.some((event) => event.id === receiptId)) return state;
  if (!["ordered", "confirmed", "partial"].includes(order.status))
    throw new Error("Send an order before receiving it.");
  date(input.receivedAt);
  const seen = new Set<string>();
  const lines = input.lines.map((line) => {
    whole(line.units, "Received quantity", true);
    if (seen.has(line.skuId)) throw new Error("Receive each SKU only once.");
    seen.add(line.skuId);
    const original = order.lines.find((item) => item.skuId === line.skuId);
    if (!original || line.units > original.units - original.receivedUnits)
      throw new Error("Received quantity exceeds the outstanding units.");
    return { ...line, unitCostCents: original.unitCostCents };
  });
  if (!lines.length) throw new Error("Enter at least one received quantity.");
  const book = receiveMerchantStock(state.book, {
    id: receiptId,
    receivedAt: input.receivedAt,
    lines,
    source: `PO ${order.number}`,
    channel: order.channel,
    destination: order.deliveryTo,
  });
  const updated = order.lines.map((line) => ({
    ...line,
    receivedUnits:
      line.receivedUnits + (lines.find((receipt) => receipt.skuId === line.skuId)?.units ?? 0),
  }));
  const complete = updated.every((line) => line.receivedUnits === line.units);
  const orders = state.orders.map((item): MerchantOrder =>
    item.id === order.id
      ? {
          ...item,
          lines: updated,
          status: complete ? "received" : "partial",
          events: [
            ...item.events,
            {
              id: receiptId,
              at: input.receivedAt,
              label: `Received ${sum(lines.map((line) => line.units))} units`,
            },
          ],
        }
      : item,
  );
  return { orders, book: syncMerchantOrderInbound(book, orders, state.orders) };
}

export function readMerchantBuyingSummary(orders: MerchantOrder[]) {
  const needs = orders.filter((order) => merchantOrderGroup(order) === "Needs You");
  const waiting = orders.filter((order) => merchantOrderGroup(order) === "Waiting");
  const soon = orders.filter(
    (order) =>
      !["draft", "received", "cancelled"].includes(order.status) &&
      Date.parse(order.expectedAt) >= Date.parse(merchantAsOf) &&
      Date.parse(order.expectedAt) <= Date.parse(merchantAsOf) + 30 * 86400000,
  );
  return {
    needs,
    waiting,
    soon,
    needsCents: sum(needs.map(merchantOrderOutstanding)),
    waitingCents: sum(waiting.map(merchantOrderOutstanding)),
    soonCents: sum(soon.map(merchantOrderOutstanding)),
  };
}

/** Drafts reserve buying capacity without becoming expected receipts. */
export function readMerchantBuyingBudget(
  book: MerchantInventoryBook,
  orders: MerchantOrder[],
  budgetCents = Math.round(sum(book.skus.map((sku) => sku.dailyDemand * 90 * sku.unitCostCents))),
) {
  whole(budgetCents, "Buying budget");
  const seasonStart = `${merchantAsOf.slice(0, 4)}-09-01`;
  const receipts = book.receipts.filter(
    (receipt) =>
      (receipt.status === "received" ? receipt.receivedAt : receipt.expectedAt)!.slice(0, 10) >=
      seasonStart,
  );
  const receivedCents = sum(
    receipts
      .filter((receipt) => receipt.status === "received")
      .map((receipt) => receipt.units * receipt.unitCostCents),
  );
  const expectedCents = sum(
    receipts
      .filter((receipt) => receipt.status === "expected")
      .map((receipt) => receipt.units * receipt.unitCostCents),
  );
  const manualCommitments = sum(
    orders
      .filter(
        (order) =>
          !order.lines.length && ["ordered", "confirmed", "partial"].includes(order.status),
      )
      .map(merchantOrderOutstanding),
  );
  const draftCents = sum(
    orders.filter((order) => order.status === "draft").map((order) => order.amountCents),
  );
  const committedCents = expectedCents + manualCommitments + draftCents;
  const forecastCents = receivedCents + committedCents;
  const remainingCents = budgetCents - forecastCents;
  const orderReceivedCents = sum(orders.map(merchantOrderReceived));
  const unassignedReceivedCents = Math.max(0, receivedCents - orderReceivedCents);
  const allocatedCents = sum(
    orders.map((order) =>
      order.status === "cancelled" ? merchantOrderReceived(order) : order.budgetCents,
    ),
  );
  const reserveCents = budgetCents - unassignedReceivedCents - allocatedCents;
  return {
    budgetCents,
    receivedCents,
    expectedCents: expectedCents + manualCommitments,
    draftCents,
    committedCents,
    forecastCents,
    remainingCents,
    availableCents: Math.max(0, remainingCents),
    overBudgetCents: Math.max(0, -remainingCents),
    allocatedCents,
    reserveCents,
    availableReserveCents: Math.max(0, reserveCents),
  };
}

/** Cover moves season reserve into this line's allocation; forecast and stock do not change. */
export function coverMerchantOrderOverrun(
  state: MerchantBuyingBundle,
  id: string,
  at: string,
): MerchantBuyingBundle {
  date(at);
  const order = state.orders.find((item) => item.id === id);
  if (!order || order.status === "cancelled") throw new Error("Choose an open budget line.");
  const overrunCents = Math.max(0, order.amountCents - order.budgetCents);
  if (!overrunCents) return state;
  const budget = readMerchantBuyingBudget(state.book, state.orders);
  if (overrunCents > budget.availableReserveCents)
    throw new Error(
      "The season reserve cannot cover this overrun. Reduce the forecast or release another allocation first.",
    );
  const orders = state.orders.map((item) =>
    item.id === id
      ? {
          ...item,
          budgetCents: item.budgetCents + overrunCents,
          events: [
            ...item.events,
            {
              id: `${id}:cover:${at}:${item.amountCents}`,
              at,
              label: "Overrun covered from season reserve",
            },
          ],
        }
      : item,
  );
  return { book: state.book, orders };
}

export function merchantOrdersCsv(book: MerchantInventoryBook, orders: MerchantOrder[]) {
  const cell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return (
    [
      [
        "PO",
        "Supplier",
        "Description",
        "Status",
        "Expected",
        "Total cents",
        "Received cents",
        "Outstanding cents",
      ],
      ...orders.map((order) => [
        order.number,
        book.suppliers.find((supplier) => supplier.id === order.supplierId)?.name,
        order.description,
        merchantOrderLabels[order.status],
        order.expectedAt.slice(0, 10),
        order.amountCents,
        merchantOrderReceived(order),
        merchantOrderOutstanding(order),
      ]),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n") + "\r\n"
  );
}
