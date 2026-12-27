export const verificationGroups = {
  business: {
    title: "Business Details",
    description: "Legal identity and address.",
    editor: "Edit Business Details",
    intro: "Update the legal profile used for account review.",
  },
  public: {
    title: "Public Details",
    description: "Customer-facing profile.",
    editor: "Edit Public Details",
    intro: "Update the customer-facing information shown after payment.",
  },
  management: {
    title: "Management and Ownership",
    description: "People authorized to represent the business.",
    editor: "Edit Management",
    intro: "Update the representative and owner information on file.",
  },
};

export type Section = keyof typeof verificationGroups;
export const sampleProfile = {
  legalName: "Birch & Pine Studio LLC",
  businessType: "Limited liability company",
  industry: "Digital services",
  website: "https://birch.example",
  street: "54 Hazel Street, Floor 2",
  city: "Portland",
  state: "OR",
  postal: "97205",
  country: "United States",
  taxId: "Demo EIN ending 2406",
  product: "We design and support digital workspaces for small teams.",
  publicName: "Birch & Pine Studio",
  descriptor: "BIRCH.EXAMPLE",
  supportPhone: "+1 503 555 0142",
  supportEmail: "support@birch.example",
  publicWebsite: "https://birch.example",
  supportUrl: "https://birch.example/help",
  supportNote: "Contact our team with your receipt number for order help.",
  representative: "Mira Park",
  role: "Executive, owner, and representative",
  email: "mira@birch.example",
  birthDate: "1987-05-18",
  phone: "+1 503 555 0121",
  homeStreet: "19 Oak Lane",
  homeCity: "Portland",
  homeState: "OR",
  homePostal: "97209",
  homeCountry: "United States",
  identity: "Demo ID ending 8102",
  owner: "Avery Harper",
  ownerEmail: "avery@birch.example",
  ownerRole: "Owner",
  ownerStatus: "Information provided",
};

export type Profile = typeof sampleProfile;
type Key = keyof Profile;
export type VerificationErrors = Partial<Record<Key, string>>;
export type ReviewControl = {
  key: Key;
  label: string;
  hint?: string;
  type?: "email" | "url" | "tel" | "textarea" | "date";
  options?: string[];
  readOnly?: boolean;
};

const countries = ["United States", "United Kingdom", "Canada", "Australia"];
const identityHint = "Fixed sample for local review. Do not enter real identifiers.";
export const reviewRows: Record<Section, ReviewControl[][]> = {
  business: [
    [
      {
        key: "legalName",
        label: "Legal name",
        hint: "Use the full registered name of a fictional company.",
      },
    ],
    [
      {
        key: "businessType",
        label: "Business type",
        options: [
          "Limited liability company",
          "Corporation",
          "Sole proprietorship",
          "Partnership",
          "Nonprofit",
        ],
      },
      {
        key: "industry",
        label: "Industry",
        options: ["Digital services", "Software", "Retail", "Professional services", "Education"],
      },
    ],
    [
      {
        key: "website",
        label: "Website",
        type: "url",
        hint: "Changing domains will mark the new website for review.",
      },
    ],
    [{ key: "street", label: "Street address" }],
    [
      { key: "city", label: "City" },
      { key: "state", label: "State" },
      { key: "postal", label: "Postal code" },
    ],
    [
      { key: "country", label: "Country", options: countries },
      { key: "taxId", label: "Tax ID", readOnly: true, hint: identityHint },
    ],
    [
      {
        key: "product",
        label: "Product description",
        type: "textarea",
        hint: "Describe the items or services customers receive.",
      },
    ],
  ],
  public: [
    [
      {
        key: "publicName",
        label: "Public name",
        hint: "Use the business name customers will recognize.",
      },
    ],
    [
      {
        key: "descriptor",
        label: "Statement descriptor",
        hint: "Use 5 to 22 characters, including at least one letter.",
      },
      { key: "supportPhone", label: "Support phone", type: "tel" },
    ],
    [
      { key: "supportEmail", label: "Support email", type: "email" },
      {
        key: "publicWebsite",
        label: "Business website",
        type: "url",
        hint: "This public address is distinct from the reviewed domain.",
      },
    ],
    [{ key: "supportUrl", label: "Support URL", type: "url" }],
    [
      {
        key: "supportNote",
        label: "Customer support note",
        type: "textarea",
        hint: "Describe how customers can get help with an order.",
      },
    ],
  ],
  management: [
    [
      {
        key: "representative",
        label: "Representative name",
        hint: "Use fictional details for this local preview.",
      },
    ],
    [
      {
        key: "role",
        label: "Representative role",
        options: [
          "Executive, owner, and representative",
          "Executive and representative",
          "Owner and representative",
          "Account representative",
        ],
      },
      { key: "email", label: "Representative email", type: "email" },
    ],
    [
      { key: "birthDate", label: "Date of birth", type: "date" },
      { key: "phone", label: "Phone", type: "tel" },
    ],
    [{ key: "homeStreet", label: "Street address" }],
    [
      { key: "homeCity", label: "City" },
      { key: "homeState", label: "State" },
      { key: "homePostal", label: "Postal code" },
    ],
    [
      { key: "homeCountry", label: "Country", options: countries },
      { key: "identity", label: "Identity number", readOnly: true, hint: identityHint },
    ],
    [
      { key: "owner", label: "Additional owner" },
      { key: "ownerEmail", label: "Owner email", type: "email" },
    ],
    [
      { key: "ownerRole", label: "Owner role" },
      {
        key: "ownerStatus",
        label: "Owner status",
        options: ["Information provided", "Pending review", "Action required"],
      },
    ],
  ],
};

export function reviewHost(value: string) {
  if (!/^https:\/\/[^/?#]/i.test(value) || /[\s\\]/.test(value)) return "";
  try {
    const url = new URL(value);
    return url.username || url.password || !url.hostname.includes(".") ? "" : url.hostname;
  } catch {
    return "";
  }
}

export function reviewDate(value: string) {
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? date : null;
}

// Keep the other two panels intact. Neither demo identifier can be submitted.
export function reviewSection(
  profile: Profile,
  section: Section,
  changes: Partial<Profile>,
  today = new Date().toISOString().slice(0, 10),
) {
  const next = { ...profile };
  const errors: VerificationErrors = {};
  for (const { key, label, type, options, readOnly } of reviewRows[section].flat()) {
    if (readOnly) continue;
    const value = (changes[key] ?? profile[key]).trim();
    next[key] = value;
    if (!value) errors[key] = label + " is required.";
    else if (options && !options.includes(value)) errors[key] = "Choose an available option.";
    else if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      errors[key] = "Enter a valid email address.";
    else if (type === "url" && !reviewHost(value))
      errors[key] = "Use an HTTPS website without credentials.";
    else if (
      type === "tel" &&
      (!/^\+?[\d ().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, "")))
    )
      errors[key] = "Enter a phone number with 7 to 15 digits.";
    else if (type === "date" && (!reviewDate(value) || value >= today))
      errors[key] = "Choose a valid past date.";
    else if (
      key === "descriptor" &&
      (!/[a-z]/i.test(value) || value.length < 5 || value.length > 22)
    )
      errors[key] = "Use 5 to 22 characters and include a letter.";
  }
  if (
    section === "management" &&
    next.email.toLowerCase() === next.ownerEmail.toLowerCase() &&
    !errors.ownerEmail
  )
    errors.ownerEmail = "Use a separate email for the owner.";
  return { errors, profile: Object.keys(errors).length ? profile : next };
}
