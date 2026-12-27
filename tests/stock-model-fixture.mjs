export function inventoryFixture() {
  const first = {
    id: "a",
    sku: "SKU-A",
    name: "Coast Runner",
    category: "Footwear",
    supplier: "Coast",
    location: "North",
    bin: "A-1",
    onHand: 15,
    allocated: 10,
    inbound: 12,
    outbound: 4,
    point: 8,
    pack: 5,
    costCents: 1350,
    leadDays: 5,
    updated: "2026-03-18",
  };
  return {
    lots: [
      first,
      {
        ...first,
        id: "b",
        sku: "SKU-B",
        name: "Rock Boot",
        bin: "B-2",
        onHand: 12,
        updated: "2026-03-20",
      },
      {
        ...first,
        id: "c",
        sku: "SKU-C",
        supplier: "Vale",
        name: "Cove Runner",
        bin: "A-7",
        onHand: 10,
      },
      {
        ...first,
        id: "d",
        sku: "SKU-B",
        name: "Rock Boot",
        location: "South",
        bin: "C-3",
        onHand: 25,
      },
    ],
    movements: [],
    drafts: [],
  };
}
