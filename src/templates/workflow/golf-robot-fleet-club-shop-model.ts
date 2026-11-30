import type { GolfBook } from "./golf-robot-fleet-model.ts";
import { golfAsOf, golfNowMinute, golfClubName, golfMembers } from "./golf-robot-fleet-seed.ts";
import {
  chargeGolfHouseAccount,
  createGolfClubBook,
  readGolfClubMembers,
  recordGolfHousePayment,
} from "./golf-robot-fleet-club-model.ts";

export type GolfShopCategory =
  | "Balls"
  | "Apparel"
  | "Clubs"
  | "Gloves"
  | "Accessories"
  | "Rentals"
  | "Lessons";
export interface GolfShopProduct {
  id: string;
  sku: string;
  name: string;
  category: Exclude<GolfShopCategory, "Rentals" | "Lessons">;
  priceCents: number;
  onHand: number;
  reorderAt: number;
  supplier: string;
}
export interface GolfShopLine {
  productId: string;
  name: string;
  category: GolfShopCategory;
  quantity: number;
  unitPriceCents: number;
}
export interface GolfShopSale {
  id: string;
  number: number;
  minute: number;
  memberId: string | null;
  customer: string;
  payment: "Card" | "House account";
  items: GolfShopLine[];
  status: "Completed" | "Refunded";
}
export interface GolfShopRental {
  id: string;
  equipmentId: string;
  customer: string;
  memberId: string | null;
  quantity: number;
  start: number;
  due: number;
  returnedAt: number | null;
  saleId: string;
}
export interface GolfShopLesson {
  id: string;
  coachId: string;
  memberId: string | null;
  customer: string;
  date: string;
  minute: number;
  duration: number;
  topic: string;
  status: "Booked" | "Completed" | "Cancelled";
  saleId: string;
}
/** Persisted by the parent Golf book and restored with its whole-book Undo. */
export interface GolfClubShopBook {
  products: GolfShopProduct[];
  sales: GolfShopSale[];
  rentals: GolfShopRental[];
  lessons: GolfShopLesson[];
  stockReceipts: { id: string; productId: string; quantity: number; minute: number }[];
}

export const golfShopCategories = ["Balls", "Gloves", "Apparel", "Clubs", "Accessories"] as const;
export const golfShopCoaches = [
  { id: "coach-ellis", name: "Ellis Mercer", role: "Head professional", priceCents: 12500 },
  { id: "coach-river", name: "River Amani", role: "Teaching professional", priceCents: 10000 },
  { id: "coach-jules", name: "Jules Avery", role: "Assistant professional", priceCents: 8000 },
];
export const golfShopEquipment = [
  {
    name: "Club set",
    plural: "Club sets",
    count: 10,
    detail: "Juniper fitted set",
    priceCents: 6000,
  },
  {
    name: "Push cart",
    plural: "Push carts",
    count: 10,
    detail: "Three wheel, folding",
    priceCents: 1000,
  },
  {
    name: "Electric cart",
    plural: "Electric carts",
    count: 6,
    detail: "Powered, remote",
    priceCents: 2800,
  },
  {
    name: "Rangefinder",
    plural: "Rangefinders",
    count: 6,
    detail: "Laser, slope off",
    priceCents: 1800,
  },
].flatMap((group, groupIndex) =>
  Array.from({ length: group.count }, (_, index) => ({
    ...group,
    id: `shop-equipment-${groupIndex}-${index + 1}`,
    label: `${group.name} ${String(index + 1).padStart(2, "0")}`,
    groupIndex,
  })),
);
export const golfShopToday = golfAsOf.slice(0, 10);
const golfShopTomorrow = new Date(`${golfShopToday}T12:00:00Z`);
golfShopTomorrow.setUTCDate(golfShopTomorrow.getUTCDate() + 1);
export const golfShopNextDay = golfShopTomorrow.toISOString().slice(0, 10);

export function createGolfShopProducts(): GolfShopProduct[] {
  const groups: { category: GolfShopProduct["category"]; names: string[]; prices: number[] }[] = [
    {
      category: "Balls",
      names: [
        "Dune flight balls, dozen",
        "Meadow soft balls, dozen",
        "Practice balls, 15 pack",
        `${golfClubName} crest balls, dozen`,
        "Amber flight balls, dozen",
      ],
      prices: [1800, 4200, 2600, 4800, 4400],
    },
    {
      category: "Gloves",
      names: [
        "Soft leather glove, medium",
        "Soft leather glove, large",
        "Contour glove, medium",
        "Rain gloves, pair",
      ],
      prices: [2600, 2600, 2800, 3200],
    },
    {
      category: "Apparel",
      names: [
        "Dunes polo, fern",
        "Dunes polo, chalk",
        "Heather quarter zip",
        "Storm shell, slate",
        "Juniper cap, cream",
        "Trail visor, moss",
        "Cushion socks, 3 pack",
      ],
      prices: [7800, 7800, 9200, 14500, 3200, 2600, 1800],
    },
    {
      category: "Clubs",
      names: [
        "Mallet putter, 35 in",
        "Gap wedge, 52 degrees",
        "Hybrid, 24 degrees",
        "Driver, 11 degrees",
        "Junior starter set",
      ],
      prices: [22500, 14900, 21500, 42500, 27500],
    },
    {
      category: "Accessories",
      names: [
        "Bamboo tees, 100 pack",
        "Pitch tool and marker",
        "Juniper waffle towel",
        "Sport sunscreen",
        "Rangefinder power cell",
        "Canopy umbrella",
        "Carry bag, spruce",
      ],
      prices: [1000, 1600, 2400, 1400, 1200, 4500, 23500],
    },
  ];
  return groups.flatMap((group, g) =>
    group.names.map((name, index) => {
      const low =
        (g === 0 && index === 2) ||
        (g === 1 && index === 1) ||
        (g === 2 && index === 2) ||
        (g === 4 && index === 4);
      const out = (g === 0 && index === 4) || (g === 4 && index === 5);
      const reorderAt = g === 3 ? 2 : 8 + (index % 3) * 2;
      return {
        id: `shop-product-${g}-${index + 1}`,
        sku: `JD-${g + 1}${String(index + 1).padStart(3, "0")}`,
        name,
        category: group.category,
        priceCents: group.prices[index],
        onHand: out ? 0 : low ? 4 + (index % 3) : g === 3 ? 4 : 18 + ((index * 7) % 24),
        reorderAt,
        supplier: [
          "Dunewood Sporting",
          "Creekline Golf",
          "Briar Textile",
          "Highland Clubworks",
          "Juniper Outfitters",
        ][g],
      };
    }),
  );
}

export function createGolfClubShopBook(book: GolfBook): GolfClubShopBook {
  const products = createGolfShopProducts();
  const members = readGolfClubMembers(book);
  const sales: GolfShopSale[] = book.shopSales.map((sale, index) => {
    const originalIndex = golfMembers.indexOf(sale.member);
    const originalId = originalIndex >= 0 ? `golf-member-${originalIndex + 1}` : null;
    const memberId =
      members.find((member) => member.name === sale.member || member.id === originalId)?.id ?? null;
    const rental = golfShopEquipment[index % golfShopEquipment.length];
    const coach = golfShopCoaches[index % golfShopCoaches.length];
    const product = products[index % products.length];
    const category = index < 32 ? "Rentals" : index < 45 ? "Lessons" : product.category;
    return {
      id: sale.id,
      number: 3101 + index,
      minute: sale.minute,
      memberId,
      customer: sale.member,
      payment: index % 3 === 0 ? "House account" : "Card",
      status: "Completed",
      items: [
        {
          productId: index < 32 ? rental.id : index < 45 ? coach.id : product.id,
          name:
            index < 32
              ? `${rental.name} rental`
              : index < 45
                ? `Lesson with ${coach.name}`
                : product.name,
          category,
          quantity: 1,
          unitPriceCents: sale.amountCents,
        },
      ],
    };
  });
  const occupied = [0, 1, 2, 3, 4, 10, 11, 12, 13, 14, 15, 20, 21, 22, 26];
  const rentals = occupied.map((equipmentIndex, index) => ({
    id: `shop-rental-seed-${index + 1}`,
    equipmentId: golfShopEquipment[equipmentIndex].id,
    customer: sales[index].customer,
    memberId: sales[index].memberId,
    quantity: 1,
    start: 600 + index * 12,
    due: index === 5 ? golfNowMinute - 45 : Math.min(1080, golfNowMinute + 20 + index * 15),
    returnedAt: null,
    saleId: sales[index].id,
  }));
  const slots = [
    [8, 0],
    [8, 1],
    [9, 0],
    [9, 1],
    [9, 2],
    [10, 1],
    [11, 0],
    [12, 1],
    [12, 2],
    [13, 0],
    [13, 2],
    [14, 0],
    [14, 1],
    [15, 0],
    [15, 1],
    [16, 2],
  ];
  const lessons: GolfShopLesson[] = slots.map(([hour, coach], index) => ({
    id: `shop-lesson-today-${index + 1}`,
    coachId: golfShopCoaches[coach].id,
    memberId: members[index].id,
    customer: members[index].name,
    date: golfShopToday,
    minute: hour * 60,
    duration: 60,
    topic: ["Driving", "Short game", "Putting", "Playing lesson"][index % 4],
    status: index < 13 ? "Completed" : "Booked",
    saleId: index < 13 ? sales[32 + index].id : "",
  }));
  [
    [8, 1],
    [9, 0],
    [10, 0],
    [11, 1],
    [13, 2],
    [14, 0],
    [15, 1],
    [16, 2],
  ].forEach(([hour, coach], index) =>
    lessons.push({
      id: `shop-lesson-next-${index + 1}`,
      coachId: golfShopCoaches[coach].id,
      memberId: members[index + 20].id,
      customer: members[index + 20].name,
      date: golfShopNextDay,
      minute: hour * 60,
      duration: 60,
      topic: ["Driving", "Short game", "Putting"][index % 3],
      status: "Booked",
      saleId: "",
    }),
  );
  return { products, sales, rentals, lessons, stockReceipts: [] };
}
export function readGolfClubShop(book: GolfBook): GolfClubShopBook {
  return book.club?.shop ?? createGolfClubShopBook(book);
}
function saveShop(book: GolfBook, shop: GolfClubShopBook): GolfBook {
  return { ...book, club: { ...createGolfClubBook(), ...book.club, shop } };
}
export const golfShopSaleTotal = (sale: GolfShopSale) =>
  sale.items.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0);
export function readGolfShopSummary(book: GolfBook) {
  const shop = readGolfClubShop(book);
  const live = shop.sales.filter((sale) => sale.status === "Completed");
  const totalCents = live.reduce((sum, sale) => sum + golfShopSaleTotal(sale), 0);
  const houseCents = live
    .filter((sale) => sale.payment === "House account")
    .reduce((sum, sale) => sum + golfShopSaleTotal(sale), 0);
  const low = shop.products
    .filter((product) => product.onHand <= product.reorderAt)
    .sort((a, b) => a.onHand - b.onHand);
  return {
    totalCents,
    sales: live.length,
    averageCents: live.length ? Math.round(totalCents / live.length) : 0,
    houseCents,
    low,
    soldOut: low.filter((product) => product.onHand === 0).length,
    units: shop.products.reduce((sum, product) => sum + product.onHand, 0),
    retailCents: shop.products.reduce(
      (sum, product) => sum + product.onHand * product.priceCents,
      0,
    ),
  };
}
function integer(value: number, min: number, label: string) {
  if (!Number.isSafeInteger(value) || value < min || value > 1000000)
    throw new Error(`Enter a valid ${label}.`);
}
function customerFor(
  book: GolfBook,
  memberId: string | null,
  guest: string,
  payment: GolfShopSale["payment"],
) {
  const member = readGolfClubMembers(book).find((row) => row.id === memberId);
  if (memberId && !member) throw new Error("Choose a current club member.");
  if (payment === "House account" && !member)
    throw new Error("House account payment needs a member.");
  const customer = member?.name ?? guest.trim();
  if (!customer) throw new Error("Enter the guest's name.");
  return { customer, memberId: member?.id ?? null };
}
export interface GolfShopCheckout {
  id: string;
  memberId: string | null;
  guest: string;
  payment: GolfShopSale["payment"];
  items: { productId: string; quantity: number }[];
}
function appendSale(book: GolfBook, shop: GolfClubShopBook, sale: GolfShopSale) {
  if (shop.sales.some((row) => row.id === sale.id)) return book;
  const amountCents = golfShopSaleTotal(sale);
  integer(amountCents, 1, "sale amount");
  const charged =
    sale.payment === "House account"
      ? chargeGolfHouseAccount(
          book,
          sale.memberId!,
          amountCents,
          sale.id,
          `Pro shop sale #${sale.number}`,
        )
      : book;
  return saveShop(
    {
      ...charged,
      shopSales: [
        ...charged.shopSales,
        { id: sale.id, minute: sale.minute, amountCents, member: sale.customer },
      ],
    },
    { ...shop, sales: [...shop.sales, sale] },
  );
}
function nextSale(
  shop: GolfClubShopBook,
  input: Omit<GolfShopCheckout, "items">,
  book: GolfBook,
  items: GolfShopLine[],
): GolfShopSale {
  if (!input.id.trim()) throw new Error("A sale reference is required.");
  return {
    id: input.id,
    number: Math.max(3100, ...shop.sales.map((sale) => sale.number)) + 1,
    minute: golfNowMinute,
    ...customerFor(book, input.memberId, input.guest, input.payment),
    payment: input.payment,
    items,
    status: "Completed",
  };
}
export function completeGolfShopSale(book: GolfBook, input: GolfShopCheckout): GolfBook {
  const shop = readGolfClubShop(book);
  if (shop.sales.some((sale) => sale.id === input.id)) return book;
  if (!input.items.length) throw new Error("Add at least one item.");
  const quantities = new Map<string, number>();
  input.items.forEach((line) => {
    integer(line.quantity, 1, "quantity");
    quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);
  });
  const items: GolfShopLine[] = [...quantities].map(([id, quantity]) => {
    const product = shop.products.find((row) => row.id === id);
    if (!product) throw new Error("This item is no longer on the shelf.");
    if (quantity > product.onHand)
      throw new Error(`Only ${product.onHand} ${product.name} remain.`);
    return {
      productId: id,
      name: product.name,
      category: product.category,
      quantity,
      unitPriceCents: product.priceCents,
    };
  });
  const sale = nextSale(shop, input, book, items);
  return appendSale(
    book,
    {
      ...shop,
      products: shop.products.map((product) => ({
        ...product,
        onHand: product.onHand - (quantities.get(product.id) ?? 0),
      })),
    },
    sale,
  );
}
export function refundGolfShopSale(book: GolfBook, saleId: string): GolfBook {
  const shop = readGolfClubShop(book);
  const sale = shop.sales.find((row) => row.id === saleId);
  if (!sale) throw new Error("Choose a sale to refund.");
  if (sale.status === "Refunded") return book;
  if (sale.items.some((line) => line.category === "Rentals" || line.category === "Lessons"))
    throw new Error("Check in equipment or cancel the lesson separately.");
  const amount = golfShopSaleTotal(sale);
  const credited =
    sale.payment === "House account"
      ? recordGolfHousePayment(
          book,
          sale.memberId!,
          amount,
          `${sale.id}-refund`,
          `Refund pro shop sale #${sale.number}`,
        )
      : book;
  return saveShop(
    {
      ...credited,
      shopSales: credited.shopSales.map((row) =>
        row.id === sale.id ? { ...row, amountCents: 0 } : row,
      ),
    },
    {
      ...shop,
      sales: shop.sales.map((row) => (row.id === sale.id ? { ...row, status: "Refunded" } : row)),
      products: shop.products.map((product) => ({
        ...product,
        onHand:
          product.onHand +
          sale.items
            .filter((line) => line.productId === product.id)
            .reduce((sum, line) => sum + line.quantity, 0),
      })),
    },
  );
}
export function receiveGolfShopStock(
  book: GolfBook,
  productId: string,
  quantity: number,
  receiptId: string,
): GolfBook {
  const shop = readGolfClubShop(book);
  if (shop.stockReceipts.some((row) => row.id === receiptId)) return book;
  if (!receiptId.trim()) throw new Error("A receipt reference is required.");
  integer(quantity, 1, "received quantity");
  if (!shop.products.some((product) => product.id === productId))
    throw new Error("Choose a stock item.");
  return saveShop(book, {
    ...shop,
    products: shop.products.map((product) =>
      product.id === productId ? { ...product, onHand: product.onHand + quantity } : product,
    ),
    stockReceipts: [
      ...shop.stockReceipts,
      { id: receiptId, productId, quantity, minute: golfNowMinute },
    ],
  });
}
export function saveGolfShopProduct(book: GolfBook, input: GolfShopProduct): GolfBook {
  integer(input.priceCents, 1, "price");
  integer(input.onHand, 0, "stock level");
  integer(input.reorderAt, 0, "reorder level");
  if (!input.id.trim() || !input.name.trim() || !input.sku.trim() || !input.supplier.trim())
    throw new Error("Complete the item name, SKU and supplier.");
  if (!golfShopCategories.includes(input.category)) throw new Error("Choose a shelf.");
  const shop = readGolfClubShop(book);
  if (
    shop.products.some(
      (row) => row.id !== input.id && row.sku.toLowerCase() === input.sku.trim().toLowerCase(),
    )
  )
    throw new Error("This SKU is already on a shelf.");
  const product = {
    ...input,
    name: input.name.trim(),
    sku: input.sku.trim(),
    supplier: input.supplier.trim(),
  };
  return saveShop(book, {
    ...shop,
    products: shop.products.some((row) => row.id === input.id)
      ? shop.products.map((row) => (row.id === input.id ? product : row))
      : [...shop.products, product],
  });
}
export function checkOutGolfShopRental(
  book: GolfBook,
  input: Omit<GolfShopCheckout, "items"> & { equipmentId: string; due: number },
): GolfBook {
  const shop = readGolfClubShop(book);
  if (shop.rentals.some((row) => row.id === input.id)) return book;
  const equipment = golfShopEquipment.find((row) => row.id === input.equipmentId);
  if (!equipment) throw new Error("Choose rental equipment.");
  if (shop.rentals.some((row) => row.equipmentId === equipment.id && row.returnedAt === null))
    throw new Error("This equipment is already out.");
  integer(input.due, golfNowMinute + 1, "return time");
  if (input.due > 20 * 60) throw new Error("Return equipment by 8 PM.");
  const sale = nextSale(shop, input, book, [
    {
      productId: equipment.id,
      name: `${equipment.name} rental`,
      category: "Rentals",
      quantity: 1,
      unitPriceCents: equipment.priceCents,
    },
  ]);
  const next = appendSale(book, shop, sale);
  const rental: GolfShopRental = {
    id: input.id,
    equipmentId: equipment.id,
    ...customerFor(book, input.memberId, input.guest, input.payment),
    quantity: 1,
    start: golfNowMinute,
    due: input.due,
    returnedAt: null,
    saleId: sale.id,
  };
  return saveShop(next, { ...readGolfClubShop(next), rentals: [...shop.rentals, rental] });
}
export function checkInGolfShopRental(book: GolfBook, rentalId: string): GolfBook {
  const shop = readGolfClubShop(book);
  const rental = shop.rentals.find((row) => row.id === rentalId);
  if (!rental) throw new Error("Choose an active rental.");
  if (rental.returnedAt !== null) return book;
  return saveShop(book, {
    ...shop,
    rentals: shop.rentals.map((row) =>
      row.id === rentalId ? { ...row, returnedAt: golfNowMinute } : row,
    ),
  });
}
export function bookGolfShopLesson(
  book: GolfBook,
  input: {
    id: string;
    coachId: string;
    memberId: string | null;
    guest: string;
    date: string;
    minute: number;
    topic: string;
  },
): GolfBook {
  const shop = readGolfClubShop(book);
  if (shop.lessons.some((row) => row.id === input.id)) return book;
  if (!input.id.trim()) throw new Error("A lesson reference is required.");
  if (!golfShopCoaches.some((row) => row.id === input.coachId))
    throw new Error("Choose a professional.");
  if (![golfShopToday, golfShopNextDay].includes(input.date))
    throw new Error("Choose today or tomorrow.");
  integer(input.minute, 480, "lesson time");
  if (input.minute > 960 || input.minute % 60 !== 0)
    throw new Error("Choose an hour from 8 AM to 4 PM.");
  if (input.date === golfShopToday && input.minute < golfNowMinute)
    throw new Error("Choose a future lesson hour.");
  if (
    shop.lessons.some(
      (row) =>
        row.status !== "Cancelled" &&
        row.date === input.date &&
        row.coachId === input.coachId &&
        row.minute === input.minute,
    )
  )
    throw new Error("This professional is already booked for that hour.");
  if (!input.topic.trim()) throw new Error("Choose a lesson focus.");
  const customer = customerFor(book, input.memberId, input.guest, "Card");
  if (
    shop.lessons.some(
      (row) =>
        row.status !== "Cancelled" &&
        row.memberId &&
        row.memberId === customer.memberId &&
        row.date === input.date &&
        row.minute === input.minute,
    )
  )
    throw new Error("This member already has a lesson at that hour.");
  return saveShop(book, {
    ...shop,
    lessons: [
      ...shop.lessons,
      {
        id: input.id,
        coachId: input.coachId,
        ...customer,
        date: input.date,
        minute: input.minute,
        duration: 60,
        topic: input.topic.trim(),
        status: "Booked",
        saleId: "",
      },
    ],
  });
}
export function changeGolfShopLesson(
  book: GolfBook,
  id: string,
  action: "Complete" | "Cancel",
): GolfBook {
  const shop = readGolfClubShop(book);
  const lesson = shop.lessons.find((row) => row.id === id);
  if (!lesson) throw new Error("Choose a lesson.");
  if (lesson.status !== "Booked") return book;
  if (action === "Cancel")
    return saveShop(book, {
      ...shop,
      lessons: shop.lessons.map((row) => (row.id === id ? { ...row, status: "Cancelled" } : row)),
    });
  if (lesson.date > golfShopToday || lesson.minute > golfNowMinute)
    throw new Error("A future lesson cannot be marked taught.");
  const coach = golfShopCoaches.find((row) => row.id === lesson.coachId)!;
  const sale = nextSale(
    shop,
    {
      id: `${lesson.id}-sale`,
      memberId: lesson.memberId,
      guest: lesson.customer,
      payment: lesson.memberId ? "House account" : "Card",
    },
    book,
    [
      {
        productId: coach.id,
        name: `Lesson with ${coach.name}`,
        category: "Lessons",
        quantity: 1,
        unitPriceCents: coach.priceCents,
      },
    ],
  );
  const next = appendSale(book, shop, sale);
  return saveShop(next, {
    ...readGolfClubShop(next),
    lessons: shop.lessons.map((row) =>
      row.id === id ? { ...row, status: "Completed", saleId: sale.id } : row,
    ),
  });
}
export function removeGolfShopProduct(book: GolfBook, productId: string): GolfBook {
  const shop = readGolfClubShop(book);
  if (!shop.products.some((product) => product.id === productId))
    throw new Error("Choose a shelf item.");
  return saveShop(book, {
    ...shop,
    products: shop.products.filter((product) => product.id !== productId),
  });
}

export const shopMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);

export const golfShopPriorHourly = [
  16200, 19400, 22800, 20100, 13700, 21500, 24100, 19000, 15600, 12500, 8000,
];
