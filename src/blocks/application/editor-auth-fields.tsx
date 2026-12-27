import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import "./dialog-variants/first-run/first-run.css";
import { usePolicy } from "./editor-auth-context";
import {
  CheckRule,
  NumericRule,
  PolicyNote,
  RadioRules,
  Rules,
  RuleRow,
  SelectRule,
  ToggleRule,
} from "./editor-auth-controls";
import { nameError, policySummary } from "./editor-auth-model";

export function EmailRules() {
  const { policy: p } = usePolicy();
  const primary = p.identifier === "Email address";
  return (
    <>
      <Rules>
        <ToggleRule
          name="emailSignup"
          label="Sign-up with email"
          description="Allow new accounts with a verified email address."
          muted
        />
        <ToggleRule
          name="emailRequired"
          label="Require email address"
          description="Keep a reachable address on every account."
          disabled={primary || !p.emailSignup}
        >
          {primary && (
            <PolicyNote label="Required method">
              Email is the primary identifier. Change it under User Model to make email optional.
            </PolicyNote>
          )}
        </ToggleRule>
        <ToggleRule
          name="verifyEmail"
          label="Verify at sign-up"
          description="Confirm ownership before creating a new account."
          tag="Recommended"
          disabled={!p.emailSignup}
        >
          {p.emailSignup && p.verifyEmail && (
            <fieldset className="min-w-0 space-y-3">
              <legend className="text-sm font-medium">Verification methods</legend>
              <p className="mt-0.5 text-sm leading-5.5 text-muted-foreground">
                Choose how users confirm access to their address.
              </p>
              <CheckRule
                name="verifyCode"
                label="One-time verification code"
                description="Send a short code to the submitted address."
              />
              <CheckRule
                name="verifyLink"
                label="Verification link"
                description="Send a secure link that expires after use."
              />
            </fieldset>
          )}
        </ToggleRule>
        <ToggleRule
          name="fixedEmail"
          label="Restrict email changes"
          description="Prevent users from changing their email after sign-up."
          disabled={!p.emailSignup}
        />
      </Rules>
      <Rules>
        <ToggleRule
          name="emailLogin"
          label="Sign-in with email"
          description="Allow returning users to sign in with their email address."
          muted
        />
        <ToggleRule
          name="loginCode"
          label="Email verification code"
          description="Users can sign in with a one-time code."
          disabled={!p.emailLogin}
        />
        <ToggleRule
          name="loginLink"
          label="Email verification link"
          description="Users can sign in from a link in their inbox."
          disabled={!p.emailLogin}
        />
      </Rules>
    </>
  );
}

export function PhoneRules() {
  const { policy: p } = usePolicy();
  return (
    <>
      <PolicyNote label="SMS allowlist">
        Only phone numbers in supported messaging regions can receive a code.
      </PolicyNote>
      <Rules>
        <ToggleRule
          muted
          name="phoneSignup"
          label="Sign-up with phone"
          description="Allow users to create accounts with a phone number."
        />
        <RuleRow
          label="Country allowlist"
          description="Choose the supported messaging regions."
          control={
            <SelectRule
              name="countries"
              label="Country allowlist"
              options={["US, CA, UK, EU", "US and Canada", "UK and EU"]}
            />
          }
        />
        <RuleRow
          label="Verification channel"
          description="Choose the primary way to verify a number."
          control={
            <SelectRule
              name="channel"
              label="Verification channel"
              options={["SMS code", "Voice call", "WhatsApp"]}
            />
          }
        />
        <ToggleRule
          name="verifiedPhone"
          label="Require verified phone"
          description="Confirm the first code before creating an account."
          disabled={!p.phoneSignup}
        />
        <ToggleRule
          name="blockDisposable"
          label="Block disposable numbers"
          description="Reject temporary numbers during registration."
          disabled={!p.phoneSignup}
        />
      </Rules>
      <Rules>
        <ToggleRule
          muted
          name="phoneLogin"
          label="Sign-in with phone"
          description="Allow returning users to sign in with a phone number."
        />
        <ToggleRule
          name="sms"
          label="SMS one-time code"
          description="Send a short-lived code to the registered number."
          disabled={!p.phoneLogin}
        />
        <ToggleRule
          name="voice"
          label="Voice fallback"
          description="Offer a spoken code if a text message fails to arrive."
          disabled={!p.phoneLogin}
        />
        <ToggleRule
          name="chat"
          label="WhatsApp fallback"
          description="Use approved message templates in eligible regions."
          disabled={!p.phoneLogin}
        />
      </Rules>
      <Rules>
        <RuleRow muted label="SMS Guardrails" description="Delivery limits and abuse prevention." />
        <RuleRow
          label="Retry limit"
          description="How many codes can be sent before a cooldown?"
          control={<NumericRule name="retries" label="Retry limit" max={10} />}
        />
        <RuleRow
          label="SMS template"
          control={
            <SelectRule
              name="template"
              label="SMS template"
              options={["Standard login code", "Short code", "Localized code"]}
            />
          }
        />
        <ToggleRule
          name="screening"
          label="Fraud screening"
          description="Check delivery patterns and the destination region."
        />
      </Rules>
    </>
  );
}

function UsernameDialog() {
  const { policy, patch } = usePolicy();
  const [open, setOpen] = useState(false);
  const [rules, setRules] = useState({
    minName: policy.minName,
    maxName: policy.maxName,
    symbols: policy.symbols,
  });
  const [issue, setIssue] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (value) {
          setRules({ minName: policy.minName, maxName: policy.maxName, symbols: policy.symbols });
          setIssue("");
        }
        setOpen(value);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          Update rules
        </Button>
      </DialogTrigger>
      <DialogSurface
        id={1}
        title="Username rules"
        description="Set the length limits for new usernames."
        footer={
          <>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              onClick={() => {
                const message = nameError(rules);
                if (message) {
                  setIssue(message);
                  return;
                }
                patch(rules);
                setOpen(false);
              }}
            >
              Apply rules
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {(["minName", "maxName"] as const).map((key) => (
            <Field key={key} className="gap-1.5">
              <FieldLabel htmlFor={key}>
                {key === "minName" ? "Minimum length" : "Maximum length"}
              </FieldLabel>
              <Input
                id={key}
                type="number"
                min={1}
                max={64}
                value={rules[key]}
                aria-invalid={Boolean(issue)}
                onChange={(event) => {
                  setIssue("");
                  setRules({ ...rules, [key]: event.target.value });
                }}
              />
            </Field>
          ))}
          <Field orientation="horizontal">
            <FieldLabel htmlFor="extended-symbols">Extended symbols</FieldLabel>
            <Switch
              id="extended-symbols"
              checked={rules.symbols}
              onCheckedChange={(symbols) => setRules({ ...rules, symbols })}
            />
          </Field>
          {issue && <FieldError>{issue}</FieldError>}
        </div>
      </DialogSurface>
    </Dialog>
  );
}

export function UsernameRules() {
  const { policy } = usePolicy();
  return (
    <>
      <Rules>
        <ToggleRule
          muted
          name="usernameSignup"
          label="Sign-up with username"
          description="Let new users choose a username during registration."
        />
        <ToggleRule
          name="usernameLogin"
          label="Sign-in with username"
          description="Allow returning users to enter their username."
        />
      </Rules>
      <Rules>
        <RuleRow
          muted
          label="Username Rules"
          description="Length and character limits for new usernames."
          control={<UsernameDialog />}
        />
        <RuleRow label="Minimum length" control={<span>{policy.minName} characters</span>} />
        <RuleRow label="Maximum length" control={<span>{policy.maxName} characters</span>} />
        <RuleRow
          label="Extended symbols"
          control={<Badge variant="outline">{policy.symbols ? "On" : "Off"}</Badge>}
        />
      </Rules>
    </>
  );
}

export function PasswordRules() {
  const { policy: p } = usePolicy();
  return (
    <>
      <PolicyNote label="Password recovery caution" caution>
        Keep recovery and compromised password checks enabled for production accounts.
      </PolicyNote>
      <Rules>
        <ToggleRule
          muted
          name="passwordLogin"
          label="Password sign-in"
          description="Let users sign in with a password."
        />
        <ToggleRule
          name="recovery"
          disabled={!p.passwordLogin}
          label="Password recovery"
          description="Send recovery codes to verified destinations only."
        />
        <ToggleRule
          name="compromised"
          disabled={!p.passwordLogin}
          label="Compromised password check"
          description="Block passwords found in known breaches."
        />
      </Rules>
      <Rules>
        <RuleRow
          muted
          label="Password Policy"
          description="Requirements for new passwords."
          control={<Badge variant="outline">{p.lengthRule ? "Enforced" : "Optional"}</Badge>}
        />
        <ToggleRule
          name="lengthRule"
          disabled={!p.passwordLogin}
          label="Minimum length"
          description={"Require at least " + (p.minLength || "…") + " characters."}
        >
          {p.lengthRule && (
            <NumericRule name="minLength" label="Minimum characters" min={8} max={128} />
          )}
        </ToggleRule>
        <ToggleRule
          name="complexity"
          disabled={!p.passwordLogin}
          label="Require complexity"
          description="Require a number, a symbol, and both uppercase and lowercase letters."
        />
      </Rules>
    </>
  );
}

export function PasskeyRules() {
  const { policy: p } = usePolicy();
  return (
    <>
      <Rules>
        <ToggleRule
          muted
          name="passkeyLogin"
          label="Passkey sign-in"
          tag="Beta"
          description="Allow sign-in with a passkey on a trusted device."
        />
        <ToggleRule
          name="discoverable"
          disabled={!p.passkeyLogin}
          label="Discoverable credentials"
          description="Let the device suggest passkeys before an identifier is entered."
        />
        <ToggleRule
          name="recent"
          disabled={!p.passkeyLogin}
          label="Require recent verification"
          description="Ask users to verify again before sensitive changes."
        />
      </Rules>
      <Rules>
        <RuleRow
          muted
          label="Allowed Authenticators"
          description="Registration methods accepted by default."
        />
        <RuleRow label="Allowed authenticators">
          <CheckRule
            name="platform"
            label="Platform authenticators"
            description="Built-in device security, including screen lock and biometrics."
          />
          <CheckRule
            name="securityKey"
            label="Security keys"
            description="Hardware keys that support WebAuthn."
          />
        </RuleRow>
      </Rules>
    </>
  );
}

export function ProtectionRules() {
  const { policy: p } = usePolicy();
  return (
    <>
      <PolicyNote caution label="Lockout policy caution">
        Review support availability before applying a stricter lockout policy.
      </PolicyNote>
      <Rules>
        <ToggleRule
          muted
          name="lockout"
          label="Lockout policy"
          description="Limit repeated failed attempts to sign in."
        />
        {p.lockout && (
          <>
            <RuleRow
              label="Maximum attempt limit"
              description="Number of failed attempts before an account is locked."
              control={<NumericRule name="attempts" label="Maximum attempt limit" max={100} />}
            />
            <RuleRow
              label="Lockout duration"
              description="Choose when a locked account can sign in again."
            >
              <RadioRules
                name="lockoutType"
                label="Lockout duration"
                options={[
                  {
                    label: "Indefinite lockout",
                    description: "An administrator must unlock the account.",
                  },
                  {
                    label: "Time limit",
                    description: "Automatically unlock the account after a delay.",
                  },
                ]}
              />
              {p.lockoutType === "Time limit" && (
                <div className="flex flex-wrap gap-2 pl-6">
                  <NumericRule name="duration" label="Lockout duration amount" max={999} />
                  <SelectRule
                    name="units"
                    label="Lockout duration unit"
                    options={["minutes", "hours", "days"]}
                  />
                </div>
              )}
            </RuleRow>
          </>
        )}
      </Rules>
      <Rules>
        <ToggleRule
          muted
          name="botProtection"
          label="Bot sign-up protection"
          description="Ask suspicious sessions to complete a browser check."
        >
          {p.botProtection && (
            <p className="text-sm text-muted-foreground">
              New sign-ups may require verification on unfamiliar devices.
            </p>
          )}
        </ToggleRule>
      </Rules>
      <Rules>
        <RuleRow
          muted
          label="User Enumeration Protection"
          description="Limit which account details sign-in messages disclose."
        />
        <div className="p-5">
          <RadioRules
            name="enumeration"
            label="User enumeration protection"
            options={[
              {
                label: "Bulk user enumeration protection",
                description: "Apply rate limits while keeping account recovery messages clear.",
              },
              {
                label: "Strict user enumeration protection",
                description: "Use the same message for every account lookup.",
              },
            ]}
          />
        </div>
      </Rules>
    </>
  );
}

export function UserModelRules() {
  const { policy } = usePolicy();
  return (
    <>
      <Rules>
        <RuleRow
          muted
          label="User Model"
          description="Profile, identity, and retention defaults."
        />
        <RuleRow
          label="Primary identifier"
          description="Choose what a new user must provide first."
          control={
            <SelectRule
              name="identifier"
              label="Primary identifier"
              options={["Email address", "Phone number", "Username"]}
            />
          }
        />
        <ToggleRule
          name="fullName"
          label="Collect profile name"
          description="Require a display name during onboarding."
        />
        <ToggleRule
          name="deletion"
          label="Allow user deletion"
          description="Allow users to request deletion from their settings."
        />
      </Rules>
      <Rules>
        <RuleRow
          muted
          label="Model Summary"
          description="Defaults for new accounts."
          control={<Badge variant="outline">4 fields</Badge>}
        />
        {policySummary(policy).map((row) => (
          <RuleRow
            key={row.field}
            label={row.field}
            description={row.description}
            tag={row.status}
            control={<span className="text-sm">{row.value}</span>}
          />
        ))}
      </Rules>
    </>
  );
}
