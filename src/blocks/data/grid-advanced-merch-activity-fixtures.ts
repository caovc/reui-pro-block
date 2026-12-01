// Original Bricklane monthly retail observations. Each order and each first-time
// buyer is attributed to a single product line, so counts add across lines.
export type MerchActivityMonth = {
  month: string;
  orders: number;
  firstOrders: number;
  reviewCount: number;
  reviewStars: number;
  agedUnits: number;
  unitCostCents: number;
};

type LineActivity = [
  orders: number,
  firstOrders: number,
  reviews: number,
  fourStarReviews: number,
  threeStarReviews: number,
  agedUnits: number,
  unitCostCents: number,
];

const lineActivity: LineActivity[] = [
  [67, 41, 18, 5, 2, 16, 1462],
  [73, 37, 23, 6, 1, 24, 1953],
  [64, 36, 13, 5, 3, 13, 2500],
  [78, 42, 21, 7, 2, 37, 3103],
  [83, 47, 27, 6, 3, 18, 2838],
  [81, 33, 16, 4, 1, 32, 3441],
  [90, 53, 31, 8, 2, 21, 4100],
  [74, 43, 19, 7, 1, 27, 4815],
  [88, 46, 24, 5, 2, 19, 4214],
  [95, 57, 29, 9, 1, 26, 4929],
  [86, 48, 26, 4, 2, 35, 5700],
  [93, 51, 25, 5, 1, 22, 6527],
];

// Monthly variation for the original demo spans the same two seasons as the sales ledger.
const seasonalOrders = [-5, -4, 2, 0, 4, 5, 2, -1, 7, 9, 14, 17];

export function createMerchActivity(lineIndex: number, months: string[]): MerchActivityMonth[] {
  const [orders, firstOrders, reviews, fourStar, threeStar, aged, unitCostCents] =
    lineActivity[lineIndex];
  return months.map((month, index) => {
    const variation = seasonalOrders[Number(month.slice(5)) - 1] + Math.floor(index / 12) * 3;
    const reviewCount = reviews + Math.floor(variation / 4);
    return {
      month,
      orders: orders + variation,
      firstOrders: firstOrders + Math.floor(variation / 3),
      reviewCount,
      reviewStars: reviewCount * 5 - fourStar - 2 * threeStar,
      agedUnits: aged + ((lineIndex + index) % 7),
      unitCostCents,
    };
  });
}
