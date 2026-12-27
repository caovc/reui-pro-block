import type { SettingsFieldDefinition } from "./dialog-variants/workspace/settings-panel";
import { initialPolicy } from "./editor-auth-model.ts";

export const hubDefaults = {
  emailSignup: initialPolicy.emailSignup,
  passwordLogin: initialPolicy.passwordLogin,
  verification: "Verification Code",
  emailRequired: initialPolicy.emailRequired,
  lifetime: "24 Hours",
  fixedEmail: initialPolicy.fixedEmail,
  name: "Iris Kwon",
  email: "iris@bricklane.example",
  username: "iris-kwon",
  zone: "Pacific Time",
  language: "English",
  publicProfile: true,
  trustedDevices: true,
  revokeAfterChange: true,
  digest: "Weekly",
  securityAlerts: true,
  productUpdates: false,
  company: "Bricklane Studio",
  slug: "studio",
  visibility: "Verified Domain",
  domainRequests: true,
  expires: "14 Days",
  role: "Member",
  sso: true,
  billingEmail: "billing@bricklane.example",
  cycle: "Annual",
  taxId: "US-00-0000001",
  theme: "System",
  support: "bricklane.example/help",
  logo: true,
  prefix: "brk_live",
  rotation: "90 Days",
  read: true,
  write: true,
  admin: false,
  endpoint: "https://api.bricklane.example/webhooks/events",
  retry: "Standard",
  signed: true,
  retention: "1 Year",
  approval: true,
  note: "Workspace owners review exports before sharing them externally.",
};
export type HubValues = typeof hubDefaults;
export type HubKey = keyof HubValues;
export type HubField = Omit<SettingsFieldDefinition, "id" | "label" | "description"> & {
  id: HubKey;
  label: string;
  description?: string;
};
export type HubSection = {
  summary: string;
  cards: { title: string; description: string; fields: HubField[] }[];
};

export const roleChoices = [
  ["Member", "Can view and update assigned work."],
  ["Admin", "Can manage members and billing."],
] as const;
export const scopeChoices = [
  ["read", "Read", "Read workspace resources."],
  ["write", "Write", "Create and update records."],
  ["admin", "Admin", "Manage billing and member access."],
] as const;
const lifetimes = ["1 Hour", "8 Hours", "24 Hours", "7 Days", "30 Days"];
export const hubSections = {
  Authentication: {
    summary: "Sign-up, password, and verification rules",
    cards: [
      {
        title: "Sign-In Methods",
        description: "Choose how users create and access accounts.",
        fields: [
          {
            id: "emailSignup",
            label: "Email Sign-Up",
            type: "switch",
            description: "Allow new users to register with email.",
          },
          {
            id: "passwordLogin",
            label: "Password Sign-In",
            type: "switch",
            description: "Keep password login available for returning users.",
          },
          {
            id: "verification",
            label: "Verification Method",
            description: "Primary email verification experience.",
            options: ["Verification Code", "Verification Link", "Code or Link"],
          },
        ],
      },
      {
        title: "Protection",
        description: "Keep account changes and sessions controlled.",
        fields: [
          {
            id: "emailRequired",
            label: "Require Email Address",
            type: "switch",
            description: "Users must keep one reachable email on file.",
          },
          {
            id: "lifetime",
            label: "Session Lifetime",
            description: "Default duration for authenticated sessions.",
            options: lifetimes,
          },
          {
            id: "fixedEmail",
            label: "Restrict Changes",
            type: "switch",
            description: "Prevent email changes after sign-up.",
          },
        ],
      },
    ],
  },
  "Profile Details": {
    summary: "Public profile and contact defaults",
    cards: [
      {
        title: "Profile Details",
        description: "Basic identity shown across the workspace.",
        fields: [
          { id: "name", label: "Full Name", description: "Shown in activity and approvals." },
          {
            id: "email",
            label: "Email Address",
            type: "email",
            description: "Primary account and recovery email.",
          },
          {
            id: "username",
            label: "Username",
            prefix: "@",
            description: "Used in mentions and profile URLs.",
          },
        ],
      },
      {
        title: "Preferences",
        description: "Localization and public profile defaults.",
        fields: [
          {
            id: "zone",
            label: "Timezone",
            description: "Used for due dates and exports.",
            options: ["Pacific Time", "Eastern Time", "London", "Singapore"],
          },
          {
            id: "language",
            label: "Language",
            description: "Controls interface copy.",
            options: ["English", "German", "French", "Spanish"],
          },
          {
            id: "publicProfile",
            label: "Public Profile",
            type: "switch",
            description: "Allow teammates to view this profile.",
          },
        ],
      },
    ],
  },
  Sessions: {
    summary: "Device trust and session lifetime",
    cards: [
      {
        title: "Session Policy",
        description: "Manage sign-in lifetime and trusted devices.",
        fields: [
          {
            id: "lifetime",
            label: "Session Lifetime",
            description: "Default duration before re-authentication.",
            options: lifetimes,
          },
          {
            id: "trustedDevices",
            label: "Trusted Devices",
            type: "switch",
            description: "Allow users to remember approved browsers.",
          },
          {
            id: "revokeAfterChange",
            label: "Revoke On Password Change",
            type: "switch",
            description: "End other sessions after password updates.",
          },
        ],
      },
    ],
  },
  Notifications: {
    summary: "Digest and security alert routing",
    cards: [
      {
        title: "Notification Routing",
        description: "Keep workspace owners informed without extra noise.",
        fields: [
          {
            id: "digest",
            label: "Digest Cadence",
            description: "Summary frequency for workspace owners.",
            options: ["Daily", "Weekly", "Monthly", "Off"],
          },
          {
            id: "securityAlerts",
            label: "Security Alerts",
            type: "switch",
            description: "Send alerts for sign-in and access events.",
          },
          {
            id: "productUpdates",
            label: "Product Updates",
            type: "switch",
            description: "Receive major release and migration notes.",
          },
        ],
      },
    ],
  },
  Organization: {
    summary: "Workspace name and visibility",
    cards: [
      {
        title: "Workspace Profile",
        description: "Public organization identity and routing.",
        fields: [
          {
            id: "company",
            label: "Company Name",
            description: "Display name for members and invoices.",
          },
          {
            id: "slug",
            label: "Workspace URL",
            description: "Short route for the customer portal.",
            prefix: "app.brick.test/",
          },
        ],
      },
      {
        title: "Workspace Access",
        description: "Control how new members discover the workspace.",
        fields: [
          {
            id: "visibility",
            label: "Visibility",
            description: "Who can request or join workspace access.",
            options: ["Invite Only", "Verified Domain", "Public"],
          },
          {
            id: "domainRequests",
            label: "Verified Domain",
            type: "switch",
            description: "Allow requests from approved email domains.",
          },
        ],
      },
    ],
  },
  Members: {
    summary: "Invite defaults and role scope",
    cards: [
      {
        title: "Invite Defaults",
        description: "Set the default access model for new members.",
        fields: [
          {
            id: "expires",
            label: "Invite Expires",
            description: "How long invite links remain valid.",
            options: ["24 Hours", "7 Days", "14 Days", "30 Days"],
          },
          {
            id: "role",
            label: "Default Role",
            description: "Base permission level for invited members.",
          },
          {
            id: "sso",
            label: "Require SSO",
            type: "switch",
            description: "Force SSO for managed workspace members.",
          },
        ],
      },
    ],
  },
  Billing: {
    summary: "Plan, invoice, and tax settings",
    cards: [
      {
        title: "Billing Profile",
        description: "Invoice delivery and plan defaults.",
        fields: [
          {
            id: "billingEmail",
            label: "Billing Email",
            type: "email",
            description: "Finance inbox for invoices and receipts.",
          },
          {
            id: "cycle",
            label: "Billing Cycle",
            description: "Default cadence for subscription charges.",
            options: ["Monthly", "Annual"],
          },
          { id: "taxId", label: "Tax ID", description: "Displayed on generated invoices." },
        ],
      },
    ],
  },
  Branding: {
    summary: "Theme, logo, and support links",
    cards: [
      {
        title: "Brand Experience",
        description: "Tune the branded surfaces customers see.",
        fields: [
          {
            id: "theme",
            label: "Theme Mode",
            description: "Default theme for customer-facing pages.",
            options: ["System", "Light", "Dark"],
          },
          {
            id: "support",
            label: "Support URL",
            description: "Help link shown in account surfaces.",
            prefix: "https://",
          },
          {
            id: "logo",
            label: "Customer Logo",
            type: "switch",
            description: "Show workspace logo in customer portals.",
          },
        ],
      },
    ],
  },
  "API Keys": {
    summary: "Credential rotation and scopes",
    cards: [
      {
        title: "Key Policy",
        description: "Configure key naming and rotation.",
        fields: [
          {
            id: "prefix",
            label: "Key Prefix",
            description: "Readable prefix for generated credentials.",
            maxLength: 32,
          },
          {
            id: "rotation",
            label: "Rotation",
            description: "How often production keys should rotate.",
            options: ["30 Days", "60 Days", "90 Days", "180 Days"],
          },
        ],
      },
      {
        title: "Default Scopes",
        description: "Scopes included with newly created keys.",
        fields: [{ id: "read", label: "Allowed Scopes" }],
      },
    ],
  },
  Webhooks: {
    summary: "Event destinations and retries",
    cards: [
      {
        title: "Event Delivery",
        description: "Configure the default webhook destination.",
        fields: [
          {
            id: "endpoint",
            label: "Endpoint URL",
            description: "Receives workspace and billing events.",
          },
          {
            id: "retry",
            label: "Retry Policy",
            description: "How long failed events should retry.",
            options: ["None", "Standard", "Extended"],
          },
          {
            id: "signed",
            label: "Signing Secret",
            type: "switch",
            description: "Sign webhook payloads before delivery.",
          },
        ],
      },
    ],
  },
  "Audit Log": {
    summary: "Retention and export policy",
    cards: [
      {
        title: "Audit Retention",
        description: "Control audit history and export behavior.",
        fields: [
          {
            id: "retention",
            label: "Retention",
            description: "How long audit events remain searchable.",
            options: ["30 Days", "90 Days", "1 Year", "3 Years"],
          },
          {
            id: "approval",
            label: "Export Approval",
            type: "switch",
            description: "Require owner approval for CSV exports.",
          },
          {
            id: "note",
            label: "Audit Note",
            type: "textarea",
            description: "Optional note attached to compliance exports.",
            maxLength: 500,
          },
        ],
      },
    ],
  },
} satisfies Record<string, HubSection>;
export type HubName = keyof typeof hubSections;
export const hubGroups = {
  Account: ["Authentication", "Profile Details", "Sessions", "Notifications"],
  Workspace: ["Organization", "Members", "Billing", "Branding"],
  Developers: ["API Keys", "Webhooks", "Audit Log"],
} as const satisfies Record<string, readonly HubName[]>;
