export const offerTypes = [
  "Single product",
  "Product bundle",
  "Subscription plan",
  "Reservation deposit",
];
export const buttonLabels = ["Reserve access", "Start checkout", "Join plan", "Pay invoice"];
export const handoffs = ["Show confirmation", "Redirect to product", "Send workspace invite"];
export const addOns = ["Guided setup", "Extended support", "Team training"];
export const optionGroups = [
  {
    title: "Customer Details",
    label: "Customer detail options",
    options: [
      ["customerName", "Collect customer name"],
      ["companyName", "Ask for company name"],
      ["shippingAddress", "Collect delivery address"],
    ],
  },
  {
    title: "Checkout Rules",
    label: "Checkout rule options",
    options: [
      ["managedAuthorization", "Run managed authorization"],
      ["paymentLimit", "Limit completed purchases"],
      ["phoneRequired", "Require phone verification"],
    ],
  },
  {
    title: "Receipt Details",
    label: "Receipt detail options",
    options: [
      ["receiptCopy", "Send branded receipt"],
      ["promoFollowUp", "Allow follow-up offers"],
      ["termsRequired", "Require terms acceptance"],
    ],
  },
] as const;
type CheckoutOption = (typeof optionGroups)[number]["options"][number][0];
export type Checkout = {
  offerType: string;
  offer: string;
  copy: string;
  handoff: string;
  url: string;
  selected: CheckoutOption[];
  extras: string[];
};
export function initialCheckout(): Checkout {
  return {
    offerType: "Product bundle",
    offer: "Growth seat bundle",
    copy: buttonLabels[0],
    handoff: handoffs[0],
    url: "https://birch.example/welcome",
    selected: ["customerName", "managedAuthorization", "receiptCopy"],
    extras: [],
  };
}

export function toggleCheckout<T extends string>(options: T[], key: T) {
  if (key === "termsRequired") return options;
  return options.includes(key) ? options.filter((item) => item !== key) : [...options, key];
}

function validReturn(value: string) {
  if (!/^https:\/\//i.test(value) || /[\s\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function checkoutErrors(draft: Checkout) {
  const errors: { offer?: string; url?: string } = {};
  if (!draft.offer.trim() || draft.offer.trim().length > 100)
    errors.offer = "Enter an offer of up to 100 characters.";
  const url = draft.url.trim();
  if (!url && draft.handoff === "Redirect to product")
    errors.url = "A redirect needs a return URL.";
  else if (url && !validReturn(url)) errors.url = "Use an HTTPS URL without credentials.";
  return errors;
}

export function checkoutSummary(draft: Checkout) {
  return [
    ["Offer type", draft.offerType],
    ["Offer", draft.offer.trim()],
    ["Add-ons", draft.extras.join(", ") || "None"],
    ["Button", draft.copy],
    ["Handoff", draft.handoff],
    ["Return URL", draft.url.trim() || "None"],
    ...optionGroups.map(({ title, options }) => [
      title,
      options
        .filter(([id]) => draft.selected.includes(id))
        .map(([, text]) => text)
        .join(", ") || "None",
    ]),
  ];
}
