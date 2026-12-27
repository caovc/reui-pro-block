// Local drafts only. These values never change a real account or sign-in service.
export const targets = ["Preview", "Staging", "Production"] as const;
export type PolicyTarget = (typeof targets)[number];
export const sections = [
  "Email",
  "Phone",
  "Username",
  "Password",
  "Passkeys",
  "Protection",
  "User Model",
] as const;
export type PolicySection = (typeof sections)[number];

export const initialPolicy = {
  emailSignup: true,
  emailRequired: true,
  verifyEmail: true,
  verifyCode: true,
  verifyLink: false,
  fixedEmail: false,
  emailLogin: true,
  loginCode: true,
  loginLink: false,
  phoneSignup: true,
  countries: "US, CA, UK, EU",
  channel: "SMS code",
  verifiedPhone: true,
  blockDisposable: true,
  phoneLogin: true,
  sms: true,
  voice: false,
  chat: false,
  retries: "5",
  template: "Standard login code",
  screening: true,
  usernameSignup: false,
  usernameLogin: false,
  minName: "4",
  maxName: "48",
  symbols: false,
  passwordLogin: true,
  recovery: true,
  compromised: true,
  lengthRule: true,
  minLength: "12",
  complexity: true,
  passkeyLogin: true,
  discoverable: true,
  recent: false,
  platform: true,
  securityKey: true,
  lockout: true,
  attempts: "100",
  lockoutType: "Time limit",
  duration: "1",
  units: "hours",
  botProtection: true,
  enumeration: "Bulk user enumeration protection",
  identifier: "Email address",
  fullName: true,
  deletion: false,
};
export type Policy = typeof initialPolicy;
export type RuleKey<T> = { [K in keyof Policy]: Policy[K] extends T ? K : never }[keyof Policy];

export function updatePolicy<K extends keyof Policy>(
  policy: Policy,
  key: K,
  value: Policy[K],
): Policy {
  const next = { ...policy, [key]: value };
  // The identifier chosen for new accounts must be available at sign-up.
  if (key === "identifier") {
    if (next.identifier === "Email address") {
      next.emailSignup = true;
      next.emailRequired = true;
    } else if (next.identifier === "Phone number") {
      next.phoneSignup = true;
    } else {
      next.usernameSignup = true;
    }
  }
  return next;
}
function inRange(value: string, min: number, max: number) {
  return /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
}

export function nameError(model: Pick<Policy, "minName" | "maxName">) {
  if (!inRange(model.minName, 1, 64) || !inRange(model.maxName, 1, 64))
    return "Use whole numbers from 1 to 64.";
  if (Number(model.minName) > Number(model.maxName))
    return "Maximum length must be at least the minimum.";
  return "";
}

type PolicyIssue = { section: PolicySection; message: string };
export function validatePolicy(policy: Policy): PolicyIssue | undefined {
  if (policy.identifier === "Email address" && (!policy.emailSignup || !policy.emailRequired)) {
    return {
      section: "Email",
      message:
        "Keep email sign-up and a required address, or change the primary identifier under User Model.",
    };
  }
  if (policy.emailSignup && policy.verifyEmail && !policy.verifyCode && !policy.verifyLink) {
    return {
      section: "Email",
      message: "Choose at least one method for verifying an email address.",
    };
  }
  if (policy.emailLogin && !policy.loginCode && !policy.loginLink) {
    return { section: "Email", message: "Choose an email sign-in code or link." };
  }
  if (policy.identifier === "Phone number" && !policy.phoneSignup)
    return {
      section: "Phone",
      message: "Enable phone sign-up or choose a different primary identifier.",
    };
  if (policy.phoneLogin && !policy.sms && !policy.voice && !policy.chat)
    return { section: "Phone", message: "Choose a delivery method for phone sign-in." };
  if ((policy.phoneSignup || policy.phoneLogin) && !inRange(policy.retries, 1, 10))
    return { section: "Phone", message: "Enter a retry limit from 1 to 10." };
  if (policy.identifier === "Username" && !policy.usernameSignup)
    return {
      section: "Username",
      message: "Enable username sign-up or choose a different primary identifier.",
    };
  const issue = nameError(policy);
  if (issue) return { section: "Username", message: issue };
  if (policy.passwordLogin && policy.lengthRule && !inRange(policy.minLength, 8, 128))
    return { section: "Password", message: "Enter a minimum length from 8 to 128 characters." };
  if (policy.passkeyLogin && !policy.platform && !policy.securityKey)
    return {
      section: "Passkeys",
      message: "Allow at least one authenticator for passkey sign-in.",
    };
  if (policy.lockout && !inRange(policy.attempts, 1, 100))
    return { section: "Protection", message: "Enter a maximum attempt limit from 1 to 100." };
  if (policy.lockout && policy.lockoutType === "Time limit" && !inRange(policy.duration, 1, 999))
    return { section: "Protection", message: "Enter a lockout duration from 1 to 999." };
  if (
    !policy.emailLogin &&
    !policy.phoneLogin &&
    !policy.usernameLogin &&
    !policy.passwordLogin &&
    !policy.passkeyLogin
  )
    return { section: "Email", message: "Leave at least one sign-in method available." };
}

export function policySummary(policy: Policy) {
  return [
    {
      field: "Primary identifier",
      value: policy.identifier,
      status: "Required",
      description: "Used for login and recovery.",
    },
    {
      field: "Public username",
      value: policy.usernameSignup
        ? policy.minName + "–" + policy.maxName + " characters"
        : "Not collected",
      status: policy.identifier === "Username" ? "Required" : "Optional",
      description: "Used in profile links and mentions.",
    },
    {
      field: "Profile name",
      value: policy.fullName ? "Display name" : "Not collected",
      status: policy.fullName ? "Required" : "Optional",
      description: "Appears in team lists and invitations.",
    },
    {
      field: "Account retention",
      value: policy.deletion ? "Self-service requests" : "Admin requests only",
      status: "90 days",
      description: "Soft-deleted accounts can be restored during this period.",
    },
  ];
}
export function policyTargets(): Record<PolicyTarget, Policy> {
  return {
    Preview: { ...initialPolicy },
    Staging: { ...initialPolicy },
    Production: { ...initialPolicy },
  };
}
