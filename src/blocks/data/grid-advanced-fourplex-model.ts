export const fourplexGroups = [
  "GROWTH RATES",
  "REVENUES",
  "EXPENSES",
  "CASH FLOW",
  "RETURNS",
] as const;
export type FourplexGroup = (typeof fourplexGroups)[number];
export type FourplexBasis = "Monthly" | "Annual" | "% Eff. Rent" | "% Gross Rent" | "Yearly";
export type FourplexLine = {
  id: string;
  name: string;
  group: FourplexGroup;
  basis: FourplexBasis;
  value: number;
  originalValue: number;
  originalBasis: FourplexBasis;
  role?: "revenue-growth" | "expense-growth" | "appreciation-rate" | "rent" | "vacancy";
};
export type FourplexBook = {
  lines: FourplexLine[];
  overrides: Record<string, Record<number, number>>;
  price: number;
  down: number;
  closing: number;
  rate: number;
  term: number;
};

// Original local pro-forma assumptions, moved from grid-advanced-sheets.
// Stable IDs keep dependent formulas and overrides intact when a line is renamed.
export function createFourplexBook(): FourplexBook {
  const seeds: Omit<FourplexLine, "originalValue" | "originalBasis">[] = [
    {
      id: "revenue-growth",
      name: "Revenue Growth",
      group: "GROWTH RATES",
      basis: "Yearly",
      value: 3.5,
      role: "revenue-growth",
    },
    {
      id: "expense-growth",
      name: "Expense Growth",
      group: "GROWTH RATES",
      basis: "Yearly",
      value: 2.5,
      role: "expense-growth",
    },
    {
      id: "appreciation-rate",
      name: "Appreciation Rate",
      group: "GROWTH RATES",
      basis: "Yearly",
      value: 3,
      role: "appreciation-rate",
    },
    {
      id: "rent",
      name: "Rental Income",
      group: "REVENUES",
      basis: "Monthly",
      value: 3950,
      role: "rent",
    },
    {
      id: "vacancy",
      name: "Vacancy",
      group: "REVENUES",
      basis: "% Gross Rent",
      value: 7,
      role: "vacancy",
    },
    { id: "parking", name: "Parking", group: "REVENUES", basis: "Monthly", value: 120 },
    { id: "other-income", name: "Other Income", group: "REVENUES", basis: "Monthly", value: 85 },
    { id: "taxes", name: "Property Taxes", group: "EXPENSES", basis: "Annual", value: 4680 },
    { id: "insurance", name: "Insurance", group: "EXPENSES", basis: "Annual", value: 1380 },
    { id: "management", name: "Property Mgmt", group: "EXPENSES", basis: "% Eff. Rent", value: 8 },
    { id: "repairs", name: "Repairs", group: "EXPENSES", basis: "Annual", value: 2650 },
    { id: "utilities", name: "Utilities", group: "EXPENSES", basis: "Monthly", value: 185 },
    { id: "reserves", name: "Capital Reserves", group: "EXPENSES", basis: "Annual", value: 1200 },
  ];
  return {
    lines: seeds.map((line) => ({ ...line, originalValue: line.value, originalBasis: line.basis })),
    overrides: {},
    price: 425000,
    down: 25,
    closing: 8500,
    rate: 6.5,
    term: 30,
  };
}

export function fourplexBasisOptions(line: FourplexLine): FourplexBasis[] {
  if (line.group === "GROWTH RATES") return ["Yearly"];
  if (line.basis === "% Gross Rent") return ["% Gross Rent"];
  return line.group === "EXPENSES" ? ["Annual", "Monthly", "% Eff. Rent"] : ["Monthly", "Annual"];
}
export function fourplexIsPercent(line: FourplexLine) {
  return line.basis === "Yearly" || line.basis.startsWith("%");
}

/** A single model drives every row and all focused-year KPIs. */
export function readFourplex(book: FourplexBook) {
  const role = (name: NonNullable<FourplexLine["role"]>) =>
    book.lines.find((line) => line.role === name);
  const growth = (
    name: "revenue-growth" | "expense-growth" | "appreciation-rate",
    year: number,
  ) => {
    const line = role(name);
    return line ? (book.overrides[line.id]?.[year] ?? line.value) : 0;
  };
  const factor = (name: "revenue-growth" | "expense-growth", year: number) =>
    Array.from({ length: year }, (_, index) => 1 + growth(name, index + 1) / 100).reduce(
      (total, rate) => total * rate,
      1,
    );
  const loan = book.price * (1 - book.down / 100);
  const cash = (book.price * book.down) / 100 + book.closing;
  const months = Math.max(1, Math.round(book.term * 12));
  const monthlyRate = book.rate / 1200;
  const payment =
    monthlyRate > 0
      ? (loan * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months))
      : loan / months;
  const balance = (year: number) => {
    const elapsed = Math.min(months, Math.max(0, year * 12));
    if (elapsed >= months) return 0;
    return Math.max(
      0,
      monthlyRate > 0
        ? loan * Math.pow(1 + monthlyRate, elapsed) -
            (payment * (Math.pow(1 + monthlyRate, elapsed) - 1)) / monthlyRate
        : loan - payment * elapsed,
    );
  };
  function annual(line: FourplexLine, year: number): number {
    const override = book.overrides[line.id]?.[year];
    if (override !== undefined) return override;
    if (line.group === "GROWTH RATES")
      return year === 0 && line.role !== "appreciation-rate" ? 0 : line.value;
    if (line.basis === "% Gross Rent") return (-grossRent(year) * line.value) / 100;
    if (line.basis === "% Eff. Rent") return (effectiveRent(year) * line.value) / 100;
    return (
      line.value *
      (line.basis === "Monthly" ? 12 : 1) *
      (line.group === "REVENUES"
        ? factor("revenue-growth", year)
        : line.group === "EXPENSES"
          ? factor("expense-growth", year)
          : 1)
    );
  }
  const grossRent = (year: number) => {
    const line = role("rent");
    return line ? annual(line, year) : 0;
  };
  const effectiveRent = (year: number) => {
    return (
      grossRent(year) +
      book.lines
        .filter((line) => line.group === "REVENUES" && line.basis === "% Gross Rent")
        .reduce((sum, line) => sum + annual(line, year), 0)
    );
  };
  const groupTotal = (group: FourplexGroup, year: number) =>
    book.lines
      .filter((line) => line.group === group)
      .reduce((sum, line) => sum + annual(line, year), 0);
  const income = (year: number) => groupTotal("REVENUES", year);
  const expenses = (year: number) => groupTotal("EXPENSES", year);
  const noi = (year: number) => income(year) - expenses(year);
  const debtService = (year: number) => -payment * Math.max(0, Math.min(12, months - year * 12));
  const cashAvailable = (year: number) => noi(year) + groupTotal("CASH FLOW", year);
  const netCashFlow = (year: number) => cashAvailable(year) + debtService(year);
  const principal = (year: number) => balance(year) - balance(year + 1);
  const appreciation = (year: number) =>
    (book.price *
      Array.from(
        { length: year },
        (_, index) => 1 + growth("appreciation-rate", index) / 100,
      ).reduce((total, rate) => total * rate, 1) *
      growth("appreciation-rate", year)) /
    100;
  const totalReturn = (year: number) =>
    netCashFlow(year) + principal(year) + appreciation(year) + groupTotal("RETURNS", year);
  // A zero cash investment has no defined return on cash. Render it as unavailable.
  const cashRoi = (year: number) => (cash > 0 ? (netCashFlow(year) / cash) * 100 : null);
  const totalRoi = (year: number) => (cash > 0 ? (totalReturn(year) / cash) * 100 : null);
  return {
    loan,
    cash,
    payment,
    balance,
    annual,
    grossRent,
    effectiveRent,
    income,
    expenses,
    noi,
    debtService,
    cashAvailable,
    netCashFlow,
    principal,
    appreciation,
    totalReturn,
    cashRoi,
    totalRoi,
  };
}

export function changeFourplexBasis(
  book: FourplexBook,
  id: string,
  basis: FourplexBasis,
): FourplexBook {
  const line = book.lines.find((entry) => entry.id === id);
  if (!line || !fourplexBasisOptions(line).includes(basis) || line.basis === basis) return book;
  const model = readFourplex(book);
  const baseAnnual =
    line.basis === "% Eff. Rent"
      ? (model.effectiveRent(0) * line.value) / 100
      : line.value * (line.basis === "Monthly" ? 12 : 1);
  const value =
    basis === "Monthly"
      ? baseAnnual / 12
      : basis === "% Eff. Rent"
        ? model.effectiveRent(0) > 0
          ? (baseAnnual / model.effectiveRent(0)) * 100
          : 0
        : baseAnnual;
  return {
    ...book,
    lines: book.lines.map((entry) => (entry.id === id ? { ...entry, basis, value } : entry)),
  };
}

export function updateFourplexLine(book: FourplexBook, id: string, name: string, value: number) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Enter a line name.");
  if (!Number.isFinite(value)) throw new Error("Enter a valid amount.");
  if (
    book.lines.some((line) => line.id !== id && line.name.toLowerCase() === trimmed.toLowerCase())
  )
    throw new Error("Use a different line name.");
  const current = book.lines.find((line) => line.id === id);
  if (!current) return book;
  if ((current.group === "REVENUES" || current.group === "EXPENSES") && value < 0)
    throw new Error("Use a non-negative amount for revenue and expense inputs.");
  if (fourplexIsPercent(current) && (value < 0 || value > 100))
    throw new Error("Enter a percentage from 0 to 100.");
  return {
    ...book,
    lines: book.lines.map((line) => (line.id === id ? { ...line, name: trimmed, value } : line)),
  };
}

export function addFourplexLine(
  book: FourplexBook,
  group: Exclude<FourplexGroup, "GROWTH RATES">,
  id: string,
  duplicateId?: string,
) {
  if (book.lines.some((line) => line.id === id)) throw new Error("This line already exists.");
  const original = book.lines.find((line) => line.id === duplicateId);
  const base = original
    ? `${original.name} copy`
    : group === "REVENUES"
      ? "New Revenue"
      : group === "EXPENSES"
        ? "New Expense"
        : group === "CASH FLOW"
          ? "New Cash Item"
          : "New Return";
  let name = base;
  for (
    let suffix = 2;
    book.lines.some((line) => line.name.toLowerCase() === name.toLowerCase());
    suffix++
  )
    name = `${base} ${suffix}`;
  const basis = original?.basis ?? (group === "EXPENSES" ? "Annual" : "Monthly");
  const line: FourplexLine = {
    id,
    name,
    group,
    basis,
    value: original?.value ?? 0,
    originalValue: original?.value ?? 0,
    originalBasis: basis,
  };
  return {
    ...book,
    lines: [...book.lines, line],
    overrides: {
      ...book.overrides,
      ...(original && book.overrides[original.id]
        ? { [id]: { ...book.overrides[original.id] } }
        : {}),
    },
  };
}

export function removeFourplexLine(book: FourplexBook, id: string) {
  const overrides = { ...book.overrides };
  delete overrides[id];
  return { ...book, lines: book.lines.filter((line) => line.id !== id), overrides };
}

export function resetFourplexLine(book: FourplexBook, id: string) {
  const overrides = { ...book.overrides };
  delete overrides[id];
  return {
    ...book,
    overrides,
    lines: book.lines.map((line) =>
      line.id === id ? { ...line, value: line.originalValue, basis: line.originalBasis } : line,
    ),
  };
}

export function commitFourplexCells(
  book: FourplexBook,
  changes: { id: string; columnId: string; value: number }[],
) {
  let next = book;
  for (const change of changes) {
    const line = next.lines.find((entry) => entry.id === change.id);
    if (!line || !Number.isFinite(change.value)) continue;
    if (change.columnId === "monthly")
      next = updateFourplexLine(next, line.id, line.name, change.value);
    else if (/^year-\d+$/.test(change.columnId))
      next = {
        ...next,
        overrides: {
          ...next.overrides,
          [line.id]: {
            ...next.overrides[line.id],
            [Number(change.columnId.slice(5))]: change.value,
          },
        },
      };
  }
  return next;
}
