// The free ReUI c-tabs-7 line tabs, badge and cards use one policy per
// target. No draft or published setting leaves this local preview.
import { RotateCcw, Save } from "lucide-react";
import { useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { PolicyContext } from "./editor-auth-context";
import {
  EmailRules,
  PasskeyRules,
  PasswordRules,
  PhoneRules,
  ProtectionRules,
  UsernameRules,
  UserModelRules,
} from "./editor-auth-fields";
import {
  policyTargets,
  sections,
  targets,
  updatePolicy,
  validatePolicy,
  type Policy,
  type PolicySection,
  type PolicyTarget,
} from "./editor-auth-model";

const views = {
  Email: EmailRules,
  Phone: PhoneRules,
  Username: UsernameRules,
  Password: PasswordRules,
  Passkeys: PasskeyRules,
  Protection: ProtectionRules,
  "User Model": UserModelRules,
};
const colors = { Preview: "bg-violet-500", Staging: "bg-amber-500", Production: "bg-emerald-500" };
// Radix derives trigger and panel IDs from this value. A display label such
// as "User Model" would become two ID references in aria-labelledby.
function tabValue(section: PolicySection) {
  return section.toLowerCase().replaceAll(" ", "-");
}

function indicator(section: PolicySection, policy: Policy) {
  if (section === "Passkeys" && policy.passkeyLogin) return "bg-amber-500";
  if (
    (section === "Email" && policy.emailLogin) ||
    (section === "Username" && policy.usernameLogin) ||
    (section === "Password" && policy.passwordLogin)
  )
    return "bg-emerald-500";
  return "";
}

export default function AuthenticationEditor() {
  const [active, setActive] = useState<PolicySection>("Email");
  const [target, setTarget] = useState<PolicyTarget>("Preview");
  const [saved, setSaved] = useState(policyTargets);
  const [drafts, setDrafts] = useState(policyTargets);
  const [issue, setIssue] = useState("");
  const [receipt, setReceipt] = useState("");
  const message = useRef<HTMLDivElement>(null);
  const policy = drafts[target];
  function feedback() {
    setIssue("");
    setReceipt("");
  }
  function patch(changes: Partial<Policy>) {
    setDrafts((current) => ({ ...current, [target]: { ...current[target], ...changes } }));
    feedback();
  }
  function update<K extends keyof Policy>(key: K, value: Policy[K]) {
    setDrafts((current) => ({ ...current, [target]: updatePolicy(current[target], key, value) }));
    feedback();
  }
  function submit() {
    const invalid = validatePolicy(policy);
    if (invalid) {
      setActive(invalid.section);
      setIssue(invalid.message);
      setReceipt("");
      requestAnimationFrame(() => message.current?.focus());
      return;
    }
    setSaved((current) => ({ ...current, [target]: policy }));
    setIssue("");
    setReceipt(target + " policy saved in this local preview.");
  }

  return (
    <div className="reui-reference min-h-svh px-6 py-6 text-sm max-[359px]:px-3 sm:py-8">
      <form
        className="mx-auto w-full max-w-4xl space-y-6"
        aria-label="User Authentication"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">User Authentication</h1>
            <p className="text-muted-foreground">
              Configure sign-up, sign-in, and protection rules.
            </p>
          </div>
          <Select
            value={target}
            onValueChange={(value) => {
              const selected = targets.find((item) => item === value);
              if (selected) {
                setTarget(selected);
                feedback();
              }
            }}
          >
            <SelectTrigger aria-label="Preview target" size="sm" className="w-36">
              <SelectValue>
                <span className="flex items-center gap-2">
                  <span className={cn("size-1.5 rounded-full", colors[target])} />
                  {target}
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectGroup>
                {targets.map((name) => (
                  <SelectItem key={name} value={name}>
                    <span className={cn("size-1.5 rounded-full", colors[name])} />
                    {name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </header>

        <PolicyContext.Provider value={{ policy, patch, update }}>
          <Tabs
            value={tabValue(active)}
            onValueChange={(value) => {
              const section = sections.find((item) => tabValue(item) === value);
              if (section) {
                setActive(section);
                feedback();
              }
            }}
            className="min-w-0 gap-4"
          >
            <div className="min-w-0 overflow-x-auto [scrollbar-width:none]">
              <TabsList
                variant="line"
                aria-label="Authentication methods"
                className="h-8 gap-4 p-0"
              >
                {sections.map((section) => {
                  const color = indicator(section, policy);
                  return (
                    <TabsTrigger
                      key={section}
                      value={tabValue(section)}
                      aria-label={section}
                      className="shrink-0 gap-2 px-1 text-sm"
                      onFocus={(event) =>
                        event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
                      }
                    >
                      {color && <span aria-hidden className={cn("size-1.5 rounded-full", color)} />}
                      {section}
                      {section === "Phone" && (
                        <Badge variant="success" size="sm">
                          Pro
                        </Badge>
                      )}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>
            {issue && (
              <div
                tabIndex={-1}
                ref={message}
                className="rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Alert variant="destructive">
                  <AlertTitle>Review {active}</AlertTitle>
                  <AlertDescription>{issue}</AlertDescription>
                </Alert>
              </div>
            )}
            {sections.map((section) => {
              const View = views[section];
              return (
                <TabsContent
                  key={section}
                  value={tabValue(section)}
                  className="m-0 min-w-0 space-y-5"
                >
                  <View />
                </TabsContent>
              );
            })}
          </Tabs>
        </PolicyContext.Provider>
        <footer className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p role="status" className="min-w-0 text-muted-foreground">
            {receipt || "Policy changes stay in this local preview."}
          </p>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDrafts((current) => ({ ...current, [target]: saved[target] }));
                setIssue("");
                setReceipt(target + " draft restored to its last saved values.");
              }}
            >
              <RotateCcw />
              Discard
            </Button>
            <Button type="submit" size="sm">
              <Save />
              Save policy
            </Button>
          </div>
        </footer>
      </form>
    </div>
  );
}
