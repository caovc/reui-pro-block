export const categories = [
  "Software subscription",
  "Professional services",
  "Office supplies",
  "Hardware",
];

export const countries = ["United States", "Canada", "Germany", "United Kingdom", "Australia"];

export const documents = [
  { id: "incorporation", name: "Certificate of incorporation", note: "Legal entity proof." },
  { id: "residency", name: "Tax residency letter", note: "Needed for payment release." },
  { id: "ownership", name: "Ownership chart", note: "Confirms ownership threshold." },
  { id: "bank", name: "Bank verification letter", note: "Verifies payee details." },
];

export type Owner = { id: number; name: string; address: string; share: string };

export function newVendor() {
  return {
    company: "Cedarline Studio",
    category: categories[0],
    country: countries[0],
    owners: [
      { id: 1, name: "Lena West", address: "17 Fieldstone Walk, Fairhaven", share: "54%" },
      { id: 2, name: "Owen Dale", address: "84 Orchard Way, Fairhaven", share: "26%" },
    ],
    taxId: "DEMO-4182",
    incorporated: "06/12/2025",
    reviewed: true,
    received: ["incorporation", "bank"],
    notes: "Ask finance to review the file when the tax residency letter arrives.",
  };
}

export type Vendor = ReturnType<typeof newVendor>;

// Use hundredths of a percent so decimal shares sum exactly.
export function shareUnits(value: string) {
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?\s*%?$/.exec(value.trim());
  if (!match) return 0;
  const units = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return units > 10000 ? 0 : units;
}

export function incorporationDate(value: string, today: Date) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return false;
  const [, month, day, year] = match.map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date <= today
  );
}

export function vendorIssue(draft: Vendor, through: number, today = new Date()) {
  if (!draft.company.trim()) {
    return { step: 1, field: "company", message: "Enter the company name." };
  }
  if (!categories.includes(draft.category)) {
    return { step: 1, field: "category", message: "Choose a vendor category." };
  }
  if (!countries.includes(draft.country)) {
    return { step: 1, field: "country", message: "Choose the country of registration." };
  }
  if (through === 1) return null;

  if (!draft.owners.length) {
    return { step: 2, field: "add", message: "Add at least one owner." };
  }
  let total = 0;
  for (const [index, owner] of draft.owners.entries()) {
    const title = "Owner " + (index + 1);
    if (!owner.name.trim()) {
      return { step: 2, field: "name-" + owner.id, message: title + " needs a full name." };
    }
    if (!owner.address.trim()) {
      return {
        step: 2,
        field: "address-" + owner.id,
        message: title + " needs a registered address.",
      };
    }
    const share = shareUnits(owner.share);
    if (!share) {
      return {
        step: 2,
        field: "share-" + owner.id,
        message: title + " needs a share from 0.01% to 100%.",
      };
    }
    total += share;
    if (total > 10000) {
      return {
        step: 2,
        field: "share-" + owner.id,
        message: "Combined ownership cannot exceed 100%.",
      };
    }
  }
  if (!draft.taxId.trim()) {
    return { step: 2, field: "taxId", message: "Enter a fictional tax or VAT ID." };
  }
  if (!incorporationDate(draft.incorporated, today)) {
    return {
      step: 2,
      field: "incorporated",
      message: "Enter a valid incorporation date on or before today in MM/DD/YYYY format.",
    };
  }
  if (!draft.reviewed) {
    return { step: 2, field: "reviewed", message: "Confirm the ownership review." };
  }
  if (through === 3 && documents.filter((file) => draft.received.includes(file.id)).length < 2) {
    return { step: 3, field: "incorporation", message: "Select at least two received documents." };
  }
  return null;
}
