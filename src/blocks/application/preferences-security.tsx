// Frame and Item use the same local controls as Display. Plan access is read-only.
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Choice } from "../data/grid-advanced-shared";
import {
  PreferenceGroup,
  PreferencePage,
  PreferenceRow,
  PreferenceSwitch,
} from "./preferences-rows";

const access = [
  ["Member invitations", "Who can invite new members.", "Basic"],
  ["Project creation", "Control who can create projects.", "Business"],
  ["Custom roles", "Create and assign custom roles.", "Business"],
  ["Audit log access", "View detailed workspace activity logs.", "Enterprise"],
] as const;
const tier = {
  Basic: "success-light",
  Business: "warning-light",
  Enterprise: "focus-light",
} as const;

export default function WorkspaceSecurity() {
  const [secondFactor, setSecondFactor] = useState(false);
  const [timeout, setTimeoutChoice] = useState("4 hours");
  const [oneSession, setOneSession] = useState(false);
  const [password, setPassword] = useState(true);
  const [link, setLink] = useState(true);
  return (
    <PreferencePage
      title="Security"
      description="Define authentication rules and access boundaries for your workspace."
    >
      <PreferenceGroup
        title="Session Policy"
        description="Configure session duration and timeout rules for your workspace."
      >
        <PreferenceSwitch
          title="Enforce two-factor authentication"
          description="Require all members to enable 2FA."
          value={secondFactor}
          change={setSecondFactor}
        />
        <PreferenceRow title="Session timeout" description="Auto-logout after inactivity period.">
          <Choice
            label="Session timeout"
            options={["30 minutes", "1 hour", "4 hours", "24 hours", "Never"]}
            value={timeout}
            onChange={setTimeoutChoice}
            className="w-40 max-w-full max-[380px]:w-32"
          />
        </PreferenceRow>
        <PreferenceSwitch
          title="Single active session"
          description="Limit each user to one active session."
          value={oneSession}
          change={setOneSession}
        />
      </PreferenceGroup>
      <PreferenceGroup
        title="Login Methods"
        description="Admins can always sign in via email. Changes apply to workspace members only."
      >
        <PreferenceSwitch
          title="Password authentication"
          description="Allow members to log in with a password."
          value={password}
          change={setPassword}
        />
        <PreferenceSwitch
          title="Magic link login"
          description="Send a one-time link via email to sign in."
          value={link}
          change={setLink}
        />
        <PreferenceRow
          title="SAML single sign-on"
          description="Authenticate via your identity provider."
        >
          <Badge variant="focus-light">Enterprise</Badge>
        </PreferenceRow>
      </PreferenceGroup>
      {!password && !link && (
        <p role="status" className="text-sm text-warning-foreground">
          Members have no sign-in method in this preview. Admin email access remains available.
        </p>
      )}
      <PreferenceGroup
        title="Access Restrictions"
        description="Control which plan features are available to your workspace."
      >
        {access.map(([title, description, plan]) => (
          <PreferenceRow key={title} title={title} description={description}>
            <Badge variant={tier[plan]}>{plan}</Badge>
          </PreferenceRow>
        ))}
      </PreferenceGroup>
    </PreferencePage>
  );
}
