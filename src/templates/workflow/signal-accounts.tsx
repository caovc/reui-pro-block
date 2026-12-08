import { useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  signalAccountsCsv,
  type initialAccounts,
  type initialTeam,
} from "./signal-model";

type Team = typeof initialTeam;
type Accounts = typeof initialAccounts;
type Account = Accounts[number];

export function SignalAccounts({
  team,
  accounts,
  onAccountsChange,
  query,
  onQueryChange,
}: {
  team: Team;
  accounts: Accounts;
  onAccountsChange: Dispatch<SetStateAction<Accounts>>;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const [handover, setHandover] = useState<{ account: Account; recipient: Team[number] } | null>(
    null,
  );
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
      ({ name, ownerName }) =>
        name.toLowerCase().includes(term) || ownerName.toLowerCase().includes(term),
    );

  function openHandover(account: Account, opener: HTMLButtonElement) {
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

  return (
    <Frame>
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <FrameTitle>Account ownership</FrameTitle>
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
              <div>
                <p className="font-medium">{account.name}</p>
                <p className="text-sm text-muted-foreground">
                  {account.ownerName} · {account.open} open requests
                </p>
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
