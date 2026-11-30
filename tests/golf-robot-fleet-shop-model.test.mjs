import assert from "node:assert/strict";
import test from "node:test";
import {
  createGolfBook,
  readGolfDashboard,
} from "../src/templates/workflow/golf-robot-fleet-model.ts";
import { readGolfClubMembers } from "../src/templates/workflow/golf-robot-fleet-club-model.ts";
import {
  readGolfClubShop,
  readGolfShopSummary,
  completeGolfShopSale,
  refundGolfShopSale,
  receiveGolfShopStock,
  saveGolfShopProduct,
  golfShopEquipment,
  checkOutGolfShopRental,
  checkInGolfShopRental,
  golfShopCoaches,
  golfShopNextDay,
  golfShopToday,
  bookGolfShopLesson,
  changeGolfShopLesson,
} from "../src/templates/workflow/golf-robot-fleet-club-shop-model.ts";
const sale = (book, extra = {}) => ({
  id: "shop-test-sale",
  memberId: readGolfClubMembers(book)[0].id,
  guest: "",
  payment: "House account",
  items: [{ productId: readGolfClubShop(book).products[0].id, quantity: 2 }],
  ...extra,
});
test("shop projection keeps all65 existing sales and dashboard amount without rewriting raw fixtures", () => {
  const book = createGolfBook();
  const raw = JSON.stringify(book);
  const shop = readGolfClubShop(book);
  assert.equal(shop.products.length, 28);
  assert.equal(shop.sales.length, 65);
  assert.equal(
    readGolfShopSummary(book).totalCents,
    book.shopSales.reduce((s, r) => s + r.amountCents, 0),
  );
  assert.equal(readGolfShopSummary(book).low.length, 6);
  assert.equal(shop.rentals.filter((r) => r.returnedAt === null).length, 15);
  assert.equal(JSON.stringify(book), raw);
});
test("house checkout atomically decreases stock, appends shared sale and charges the selected member once", () => {
  const book = createGolfBook();
  const raw = JSON.stringify(book);
  const member = readGolfClubMembers(book)[0];
  const input = sale(book);
  const next = completeGolfShopSale(book, input);
  const amount = readGolfClubShop(book).products[0].priceCents * 2;
  assert.deepEqual(next.shopSales.slice(0, 65), book.shopSales);
  assert.equal(next.shopSales.length, 66);
  assert.equal(readGolfDashboard(next).shopSales, 66);
  assert.equal(readGolfClubMembers(next)[0].balanceCents, member.balanceCents + amount);
  assert.equal(
    readGolfClubShop(next).products[0].onHand,
    readGolfClubShop(book).products[0].onHand - 2,
  );
  assert.equal(next.club.accountEntries.at(-1).id, input.id);
  assert.equal(completeGolfShopSale(next, input), next);
  assert.equal(JSON.stringify(book), raw);
});
test("card guest checkout changes no member balance and combines duplicate cart lines", () => {
  const book = createGolfBook();
  const id = readGolfClubShop(book).products[0].id;
  const next = completeGolfShopSale(
    book,
    sale(book, {
      memberId: null,
      guest: "Casey Vale",
      payment: "Card",
      items: [
        { productId: id, quantity: 1 },
        { productId: id, quantity: 2 },
      ],
    }),
  );
  assert.deepEqual(readGolfClubMembers(next), readGolfClubMembers(book));
  assert.equal(readGolfClubShop(next).sales.at(-1).items[0].quantity, 3);
  assert.equal(next.shopSales.at(-1).member, "Casey Vale");
});
test("insufficient stock, missing guest/member and noninteger quantity fail without a partial charge", () => {
  const book = createGolfBook();
  const raw = JSON.stringify(book);
  for (const extra of [
    { items: [{ productId: readGolfClubShop(book).products[0].id, quantity: 999 }] },
    { memberId: null },
    { memberId: null, guest: "", payment: "Card" },
    { items: [{ productId: readGolfClubShop(book).products[0].id, quantity: 1.2 }] },
  ])
    assert.throws(() => completeGolfShopSale(book, sale(book, extra)));
  assert.equal(JSON.stringify(book), raw);
});
test("a refund credits the original account and returns shelf stock exactly once", () => {
  const book = createGolfBook();
  const next = completeGolfShopSale(book, sale(book));
  const refunded = refundGolfShopSale(next, "shop-test-sale");
  assert.equal(
    readGolfClubShop(refunded).products[0].onHand,
    readGolfClubShop(book).products[0].onHand,
  );
  assert.equal(
    readGolfClubMembers(refunded)[0].balanceCents,
    readGolfClubMembers(book)[0].balanceCents,
  );
  assert.equal(readGolfShopSummary(refunded).totalCents, readGolfShopSummary(book).totalCents);
  assert.equal(refunded.club.accountEntries.at(-1).kind, "Payment");
  assert.equal(refundGolfShopSale(refunded, "shop-test-sale"), refunded);
});
test("receiving a sold out item removes its shortage, is idempotent and does not create sales", () => {
  const book = createGolfBook();
  const product = readGolfShopSummary(book).low.find((r) => r.onHand === 0);
  const next = receiveGolfShopStock(book, product.id, product.reorderAt * 2, "receipt-test");
  assert.equal(readGolfShopSummary(next).low.length, 5);
  assert.equal(readGolfShopSummary(next).soldOut, 1);
  assert.deepEqual(next.shopSales, book.shopSales);
  assert.equal(receiveGolfShopStock(next, product.id, 1, "receipt-test"), next);
  assert.throws(() => receiveGolfShopStock(book, product.id, -1, "bad"));
});
test("new and edited shelf items validate cents, levels and unique SKU", () => {
  const book = createGolfBook();
  const product = {
    ...readGolfClubShop(book).products[0],
    id: "new-shelf",
    sku: "JD-TEST",
    name: "Juniper practice net",
    onHand: 9,
  };
  const next = saveGolfShopProduct(book, product);
  assert.equal(readGolfClubShop(next).products.length, 29);
  assert.equal(
    readGolfClubShop(saveGolfShopProduct(next, { ...product, priceCents: 2400 })).products.at(-1)
      .priceCents,
    2400,
  );
  assert.throws(() => saveGolfShopProduct(next, { ...product, id: "duplicate" }), /SKU/);
  assert.throws(() => saveGolfShopProduct(book, { ...product, priceCents: NaN }));
});
test("a rental checks out one available physical unit, charges one sale and returns without charging again", () => {
  const book = createGolfBook();
  const equipment = golfShopEquipment.find(
    (e) =>
      !readGolfClubShop(book).rentals.some((r) => r.equipmentId === e.id && r.returnedAt === null),
  );
  const input = { ...sale(book), id: "rental-test", equipmentId: equipment.id, due: 1080 };
  const next = checkOutGolfShopRental(book, input);
  assert.equal(next.shopSales.length, 66);
  assert.equal(readGolfClubShop(next).rentals.filter((r) => r.returnedAt === null).length, 16);
  assert.throws(
    () => checkOutGolfShopRental(next, { ...input, id: "duplicate-unit" }),
    /already out/,
  );
  const returned = checkInGolfShopRental(next, input.id);
  assert.equal(readGolfClubShop(returned).rentals.filter((r) => r.returnedAt === null).length, 15);
  assert.deepEqual(returned.shopSales, next.shopSales);
  assert.equal(checkInGolfShopRental(returned, input.id), returned);
});
test("lesson booking reserves a future coach hour, rejects double booking, cancellation frees it without a charge", () => {
  const book = createGolfBook();
  const input = {
    id: "lesson-test",
    coachId: golfShopCoaches[0].id,
    memberId: readGolfClubMembers(book)[0].id,
    guest: "",
    date: golfShopNextDay,
    minute: 480,
    topic: "Putting",
  };
  const next = bookGolfShopLesson(book, input);
  assert.equal(readGolfClubShop(next).lessons.length, 25);
  assert.deepEqual(next.shopSales, book.shopSales);
  assert.throws(() => bookGolfShopLesson(next, { ...input, id: "conflict" }), /already booked/);
  const cancelled = changeGolfShopLesson(next, input.id, "Cancel");
  assert.equal(readGolfClubShop(cancelled).lessons.at(-1).status, "Cancelled");
  assert.equal(
    readGolfClubShop(bookGolfShopLesson(cancelled, { ...input, id: "replacement" })).lessons.at(-1)
      .status,
    "Booked",
  );
  assert.throws(
    () => bookGolfShopLesson(book, { ...input, date: golfShopToday, minute: 480 }),
    /future/,
  );
});
test("teaching an ongoing lesson creates one shared charge and completion cannot charge it twice", () => {
  const book = createGolfBook();
  const lesson = readGolfClubShop(book).lessons.find(
    (r) => r.date === golfShopToday && r.minute === 900,
  );
  const next = changeGolfShopLesson(book, lesson.id, "Complete");
  assert.equal(next.shopSales.length, 66);
  assert.equal(readGolfClubShop(next).lessons.find((r) => r.id === lesson.id).status, "Completed");
  assert.equal(changeGolfShopLesson(next, lesson.id, "Complete"), next);
  const future = readGolfClubShop(book).lessons.find((r) => r.date === golfShopNextDay);
  assert.throws(() => changeGolfShopLesson(book, future.id, "Complete"), /future/);
});

test("a member renamed before the shop opens keeps the identity on historical house receipts", () => {
  const book = createGolfBook();
  const members = readGolfClubMembers(book);
  const name = book.shopSales[45].member;
  const member = members.find((row) => row.name === name);
  const renamed = {
    ...book,
    club: {
      teeParties: {},
      futureTeeTimes: {},
      members: members.map((row) =>
        row.id === member.id ? { ...row, name: "Avery Renamed" } : row,
      ),
    },
  };
  assert.equal(readGolfClubShop(renamed).sales[45].memberId, member.id);
});
