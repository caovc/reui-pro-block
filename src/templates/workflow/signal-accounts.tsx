import { useId, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { downloadFile } from "@/lib/download";
import {
  accountHandover,
  createSignalCompany,
  signalAccountsCsv,
  type initialTeam,
  type SignalAccount,
  type SignalCompanyDraft,
} from "./signal-model";

type Team = typeof initialTeam;
type CompanyError = Extract<ReturnType<typeof createSignalCompany>, { ok: false }>;

const options = {
  industry: ["Software", "Education", "Finance", "Healthcare", "Retail"],
  headquarters: [
    "Helsinki, Finland",
    "Lisbon, Portugal",
    "Toronto, Canada",
    "Melbourne, Australia",
  ],
  funding: ["Seed", "Bootstrapped", "Series A", "Series B", "Series C or later"],
  status: ["Trial", "Active", "Paused"],
};

function companyDraft(owner: string): SignalCompanyDraft {
  return {
    name: "",
    domain: "",
    industry: options.industry[0],
    headquarters: options.headquarters[0],
    employees: 50,
    funding: options.funding[0],
    owner,
    status: options.status[0],
  };
}

function AddCompanyDialog({
  accounts,
  team,
  onAdd,
}: {
  accounts: readonly SignalAccount[];
  team: Team;
  onAdd: (account: SignalAccount) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => companyDraft(team[0].id));
  const [error, setError] = useState<CompanyError | null>(null);

  function changeField<Key extends keyof SignalCompanyDraft>(
    field: Key,
    value: SignalCompanyDraft[Key],
  ) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    if (error?.field === field) setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = createSignalCompany(accounts, draft);
    if (!result.ok) {
      setError(result);
      document.getElementById(`${id}-${result.field}`)?.focus();
      return;
    }
    onAdd(result.account);
    setOpen(false);
  }

  const selectFields = [
    { key: "industry", label: "Industry", items: options.industry.map((name) => [name, name]) },
    {
      key: "headquarters",
      label: "Headquarters",
      items: options.headquarters.map((name) => [name, name]),
    },
    { key: "funding", label: "Funding", items: options.funding.map((name) => [name, name]) },
    { key: "owner", label: "Owner", items: team.map(({ id, name }) => [id, name]) },
    { key: "status", label: "Status", items: options.status.map((name) => [name, name]) },
  ] as const;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(companyDraft(team[0].id));
          setError(null);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm">
          Add Company
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="pr-8">Add Company</DialogTitle>
          <DialogDescription>
            Add an account and choose who will own it in this workspace.
          </DialogDescription>
        </DialogHeader>
        <form className="grid min-w-0 gap-4" noValidate onSubmit={submit}>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Field data-invalid={error?.field === "name"} className="min-w-0">
              <FieldLabel htmlFor={`${id}-name`}>Company Name</FieldLabel>
              <Input
                id={`${id}-name`}
                value={draft.name}
                required
                aria-invalid={error?.field === "name"}
                aria-describedby={error?.field === "name" ? `${id}-error` : undefined}
                onChange={(event) => changeField("name", event.currentTarget.value)}
              />
              {error?.field === "name" && <FieldError id={`${id}-error`}>{error.error}</FieldError>}
            </Field>
            <Field data-invalid={error?.field === "domain"} className="min-w-0">
              <FieldLabel htmlFor={`${id}-domain`}>Domain</FieldLabel>
              <Input
                id={`${id}-domain`}
                value={draft.domain}
                required
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="alpine-labs.test"
                aria-invalid={error?.field === "domain"}
                aria-describedby={error?.field === "domain" ? `${id}-error` : undefined}
                onChange={(event) => changeField("domain", event.currentTarget.value)}
              />
              {error?.field === "domain" && (
                <FieldError id={`${id}-error`}>{error.error}</FieldError>
              )}
            </Field>
            {selectFields.map(({ key, label, items }) => (
              <Field key={key} className="min-w-0">
                <FieldLabel htmlFor={`${id}-${key}`}>{label}</FieldLabel>
                <Select value={draft[key]} onValueChange={(value) => changeField(key, value)}>
                  <SelectTrigger id={`${id}-${key}`} className="w-full min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ))}
            <Field data-invalid={error?.field === "employees"} className="min-w-0">
              <FieldLabel htmlFor={`${id}-employees`}>Employees</FieldLabel>
              <NumberField
                id={`${id}-employees`}
                value={draft.employees}
                min={0}
                step={1}
                onValueChange={(value) => changeField("employees", value)}
              >
                <NumberFieldGroup>
                  <NumberFieldDecrement aria-label="Decrease employees" />
                  <NumberFieldInput
                    aria-invalid={error?.field === "employees"}
                    aria-describedby={error?.field === "employees" ? `${id}-error` : undefined}
                  />
                  <NumberFieldIncrement aria-label="Increase employees" />
                </NumberFieldGroup>
              </NumberField>
              {error?.field === "employees" && (
                <FieldError id={`${id}-error`}>{error.error}</FieldError>
              )}
            </Field>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit">Add Company</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SignalAccounts({
  team,
  accounts,
  onAccountsChange,
  query,
  onQueryChange,
}: {
  team: Team;
  accounts: SignalAccount[];
  onAccountsChange: Dispatch<SetStateAction<SignalAccount[]>>;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const [handover, setHandover] = useState<{
    account: SignalAccount;
    recipient: Team[number];
  } | null>(null);
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [message, setMessage] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const handoverOpener = useRef<HTMLButtonElement>(null);
  const term = query.trim().toLowerCase();
  const visibleAccounts = accounts
    .map((account) => ({
      ...account,
      ownerName: team.find(({ id }) => id === account.owner)?.name ?? "Unassigned",
    }))
    .filter(
      ({ name, ownerName, company }) =>
        name.toLowerCase().includes(term) ||
        ownerName.toLowerCase().includes(term) ||
        company?.domain.includes(term),
    );

  function openHandover(account: SignalAccount, opener: HTMLButtonElement) {
    const recipient = accountHandover(accounts, team, account.owner);
    if (!recipient) return;
    handoverOpener.current = opener;
    setHandover({ account, recipient });
    setHandoverOpen(true);
  }

  function confirmHandover({ account, recipient }: NonNullable<typeof handover>) {
    onAccountsChange((previous) =>
      previous.map((item) => (item.id === account.id ? { ...item, owner: recipient.id } : item)),
    );
    setHandoverOpen(false);
    setMessage(`${account.name} is now assigned to ${recipient.name}.`);
  }

  function addCompany(account: SignalAccount) {
    onAccountsChange((previous) =>
      previous.some(({ id }) => id === account.id) ? previous : [...previous, account],
    );
    setMessage(`${account.name} was added.`);
  }

  return (
    <Frame>
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <FrameTitle>Account ownership</FrameTitle>
        <div className="flex min-w-0 flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={visibleAccounts.length === 0}
            onClick={() =>
              downloadFile(
                "signal-accounts.csv",
                signalAccountsCsv(visibleAccounts),
                "text/csv;charset=utf-8",
              )
            }
          >
            Export accounts CSV
          </Button>
          <AddCompanyDialog accounts={accounts} team={team} onAdd={addCompany} />
        </div>
      </FrameHeader>
      <FramePanel>
        <label className="grid gap-1 text-sm font-medium">
          Search companies
          <Input
            ref={searchInput}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.currentTarget.value)}
          />
        </label>
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          {visibleAccounts.length
            ? `${visibleAccounts.length} ${visibleAccounts.length === 1 ? "company" : "companies"}`
            : "No companies match."}
        </p>
        <ul aria-label="Company accounts" className="mt-1 divide-y">
          {visibleAccounts.map((account) => (
            <li key={account.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-medium">{account.name}</p>
                <p className="text-sm text-muted-foreground">
                  {account.ownerName} · {account.open} open requests
                </p>
                {account.company && (
                  <div className="mt-1 space-y-1 text-sm text-muted-foreground">
                    <p>
                      {account.company.domain} · {account.company.industry}
                    </p>
                    <p>
                      {account.company.headquarters} · {account.company.employees} employees ·{" "}
                      {account.company.funding}
                    </p>
                    <Badge variant="outline">{account.company.status}</Badge>
                  </div>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-haspopup="dialog"
                aria-label={`Hand over ${account.name}`}
                onClick={(event) => openHandover(account, event.currentTarget)}
              >
                Hand over
              </Button>
            </li>
          ))}
        </ul>
        {message && (
          <p className="mt-4 text-sm" role="status">
            {message}
          </p>
        )}
      </FramePanel>
      {handover && (
        <Dialog open={handoverOpen} onOpenChange={setHandoverOpen}>
          <DialogContent
            onCloseAutoFocus={(event) => {
              const opener = handoverOpener.current;
              const target = opener?.isConnected ? opener : searchInput.current;
              handoverOpener.current = null;
              if (target) {
                event.preventDefault();
                target.focus({ preventScroll: true });
              }
            }}
          >
            <DialogHeader>
              <DialogTitle className="pr-8">Hand over {handover.account.name}</DialogTitle>
              <DialogDescription>
                {handover.recipient.name} has the lowest open workload among the other teammates.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={() => confirmHandover(handover)}>Confirm handover</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Frame>
  );
}

export function SignalSettings({
  team,
  onTeamChange,
  signInHref,
}: {
  team: Team;
  onTeamChange: (team: Team) => void;
  signInHref: string;
}) {
  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>Workspace team</FrameTitle>
        <Button variant="outline" size="sm" asChild>
          <a href={signInHref}>Demo sign in</a>
        </Button>
      </FrameHeader>
      <FramePanel>
        <ul className="divide-y">
          {team.map((member) => (
            <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={member.id}>
              <span className="font-medium">{member.name}</span>
              <Select
                value={member.role}
                onValueChange={(value) =>
                  onTeamChange(
                    team.map((item) => (item.id === member.id ? { ...item, role: value } : item)),
                  )
                }
              >
                <SelectTrigger aria-label={`${member.name} role`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Lead">Lead</SelectItem>
                  <SelectItem value="Analyst">Analyst</SelectItem>
                  <SelectItem value="Viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </li>
          ))}
        </ul>
      </FramePanel>
    </Frame>
  );
}

export function SignalSignIn() {
  const [message, setMessage] = useState("");
  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "")
      .trim()
      .toLowerCase();
    setMessage(
      email === "demo@brick.test"
        ? "A production workspace would send a one-time sign-in link."
        : "Use demo@brick.test to preview a sign-in link.",
    );
  }
  return (
    <Frame className="max-w-lg">
      <FrameHeader>
        <FrameTitle>Email sign-in preview</FrameTitle>
      </FrameHeader>
      <FramePanel>
        <form onSubmit={signIn} className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Use demo@brick.test to preview email sign-in. The demo runs locally.
          </p>
          <label className="grid gap-2 text-sm">
            Email address
            <Input name="email" type="email" autoComplete="email" required />
          </label>
          <Button type="submit">Preview sign-in link</Button>
          {message && (
            <p role="status" className="text-sm">
              {message}
            </p>
          )}
        </form>
      </FramePanel>
    </Frame>
  );
}
