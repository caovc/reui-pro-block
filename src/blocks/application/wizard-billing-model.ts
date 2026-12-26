export const billingOwner = {
  firstName: "Jordan",
  lastName: "Ellis",
  mobile: "+1 212 555 0131",
  email: "jordan@example.com",
  handle: "birch-studio",
  company: "Birch Studio",
  role: "Procurement owner",
  country: "United States",
  billingEmail: "billing@example.com",
  cycle: "Quarterly",
  limit: "25000",
  receiptCopies: "accounts@example.com",
  taxId: "US-458216",
  poNumber: "PO-2026-412",
  alerts: true,
};

export type BillingOwner = typeof billingOwner;
export type BillingErrors = Partial<Record<keyof BillingOwner, string>>;
const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ownerErrors(values: BillingOwner) {
  const errors: BillingErrors = {};
  if (!values.firstName.trim()) errors.firstName = "Enter a first name.";
  if (!values.lastName.trim()) errors.lastName = "Enter a last name.";
  if (!email.test(values.email.trim())) errors.email = "Enter a valid work email.";
  if (values.handle.trim() && !/^[\w.-]+$/.test(values.handle.trim()))
    errors.handle = "Use letters, numbers, dots, hyphens or underscores.";
  if (!values.company.trim()) errors.company = "Enter a company name.";
  return errors;
}

export function paymentErrors(values: BillingOwner) {
  const errors: BillingErrors = {};
  if (!email.test(values.billingEmail.trim())) errors.billingEmail = "Enter a valid billing email.";
  if (!values.cycle) errors.cycle = "Choose a billing cycle.";
  if (
    values.limit.trim() &&
    (!/^\d{1,12}(?:\.\d{1,2})?$/.test(values.limit.trim()) || Number(values.limit) <= 0)
  )
    errors.limit = "Enter a positive limit with up to two decimal places.";
  if (
    values.receiptCopies.trim() &&
    values.receiptCopies.split(",").some((copy) => !email.test(copy.trim()))
  )
    errors.receiptCopies = "Enter valid email addresses separated by commas.";
  return errors;
}
