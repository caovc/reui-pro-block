import { merchNet, type MerchLine } from "./grid-advanced-merch-review-model.ts";

export function readBrandActivity(lines: MerchLine[], months: string[]) {
  const selected = [...new Set(months)].sort();
  const endMonth = selected.at(-1);
  let completeOrders = lines.length > 0 && selected.length > 0;
  let completeStock = completeOrders;
  let completeAge = completeOrders;
  let orders = 0;
  let netCents = 0;
  let newCustomers = 0;
  let reviewCount = 0;
  let reviewStars = 0;
  let agedUnits = 0;
  let closingUnits = 0;
  let stockCostCents = 0;

  for (const line of lines) {
    const activity = new Map(line.activity?.map((entry) => [entry.month, entry]));
    const ledger = new Map(line.months.map((entry) => [entry.month, entry]));
    for (const month of selected) {
      const sales = ledger.get(month);
      const observation = activity.get(month);
      if (!sales || !observation || observation.orders > sales.units) {
        completeOrders = false;
        continue;
      }
      orders += observation.orders;
      newCustomers += observation.firstOrders;
      reviewCount += observation.reviewCount;
      reviewStars += observation.reviewStars;
      netCents += merchNet(sales);
    }
    const closing = endMonth ? ledger.get(endMonth) : undefined;
    const snapshot = endMonth ? activity.get(endMonth) : undefined;
    if (closing && snapshot) {
      closingUnits += closing.closingUnits;
      stockCostCents += closing.closingUnits * snapshot.unitCostCents;
      agedUnits += snapshot.agedUnits;
      if (snapshot.agedUnits > closing.closingUnits) completeAge = false;
    } else {
      completeStock = false;
    }
  }

  return {
    orders: completeOrders ? orders : null,
    averageOrderCents: completeOrders && orders > 0 ? Math.round(netCents / orders) : null,
    newCustomers: completeOrders ? newCustomers : null,
    repeatOrdersBps:
      completeOrders && orders > 0 ? Math.round(((orders - newCustomers) / orders) * 10000) : null,
    reviewRating: completeOrders && reviewCount > 0 ? reviewStars / reviewCount : null,
    agedStockBps:
      completeStock && completeAge && closingUnits > 0
        ? Math.round((agedUnits / closingUnits) * 10000)
        : null,
    stockCostCents: completeStock ? stockCostCents : null,
    complete: completeOrders && completeStock && completeAge,
  };
}
