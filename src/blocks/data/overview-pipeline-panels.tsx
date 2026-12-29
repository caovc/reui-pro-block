import { useState } from "react";
import { ArrowDownUp, ChevronDown, Funnel, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Choice, DateChoice } from "../application/wizard-billing-fields";
import { PeopleForm, type ReturnPoint } from "./members-controls";
import { checkAddresses } from "./members-people-model";
import {
  accountDomain,
  dealIssue,
  motions,
  salesTeam,
  stages,
  type Deal,
} from "./overview-pipeline-model";

export function InviteTeammate({
  invited,
  save,
}: {
  invited: string[];
  save: (next: string[]) => void;
}) {
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(false);
  const { people, error } = checkAddresses(email, invited);
  const issue = people.length > 1 ? "Enter one email address." : error;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label="Invite sales teammate"
          className="max-sm:size-8 max-sm:p-0"
        >
          <UserPlus />
          <span className="hidden sm:inline">Invite</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Invite teammate"
        className="reui-reference w-72 max-w-[calc(100vw-2rem)]"
      >
        <form
          className="grid gap-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (issue) return;
            save([...invited, people[0].email]);
            setOpen(false);
            setEmail("");
            toast.success("Local invitation added. No email was sent.");
          }}
        >
          <h4 className="font-medium">Invite teammate</h4>
          <Input
            aria-label="Teammate email"
            type="email"
            placeholder="name@studio.example"
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <p aria-live="polite" className="text-xs text-muted-foreground">
            {email.trim() && issue ? issue : "Local demo. No email will be sent."}
          </p>
          <Button type="submit" disabled={!!issue}>
            Send invite
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

const orders = ["Account", "Close", "Probability", "Stage"];
export function DealFilters({
  order,
  sort,
  selected,
  filter,
}: {
  order: string;
  sort: (value: string) => void;
  selected: string[];
  filter: (labels: string[]) => void;
}) {
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="max-[360px]:px-2">
            <ArrowDownUp />
            {orders.find((value) => value.toLowerCase() === order) ?? "Sort"}
            <ChevronDown className="max-[360px]:hidden" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="reui-reference">
          {orders.map((label) => (
            <DropdownMenuItem key={label} onSelect={() => sort(label.toLowerCase())}>
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" aria-label="Filters" className="max-[360px]:px-2">
            <Funnel />
            Filters{selected.length > 0 && " (" + selected.length + ")"}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="reui-reference">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Stage</DropdownMenuLabel>
            {stages.map((stage) => (
              <DropdownMenuCheckboxItem
                key={stage}
                checked={selected.includes(stage)}
                onCheckedChange={(checked) =>
                  filter(
                    checked ? [...selected, stage] : selected.filter((value) => value !== stage),
                  )
                }
              >
                {stage}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

export function DealForm({
  initial,
  controls,
  create,
  save,
}: {
  initial: Deal;
  controls: ReturnPoint;
  create: boolean;
  save: (next: Deal) => void;
}) {
  const [row, edit] = useState(initial);
  const [issue, setIssue] = useState("");
  const [amount, setAmount] = useState(String(row.amount));
  const [chance, setChance] = useState(String(row.probability));
  return (
    <PeopleForm
      controls={controls}
      title={create ? "Add Deal" : "Edit deal"}
      description="Manage this local opportunity and its expected close date."
      accept={create ? "Create deal" : "Save changes"}
      error={issue}
      submit={() => {
        const draft = {
          ...row,
          account: row.account.trim(),
          domain: row.account.trim() === initial.account ? row.domain : accountDomain(row.account),
          amount: Number(amount),
          probability: chance === "" ? NaN : Number(chance),
        };
        const error = dealIssue(draft);
        if (error) {
          setIssue(error);
          return;
        }
        save({
          ...draft,
          completed:
            draft.probability === initial.probability
              ? initial.completed
              : Math.round((draft.steps * draft.probability) / 100),
        });
      }}
    >
      <label className="grid gap-2 text-sm font-medium">
        Account name
        <Input
          autoComplete="off"
          maxLength={64}
          value={row.account}
          onChange={(event) => edit({ ...row, account: event.target.value })}
        />
      </label>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Choice
          label="Account type"
          options={motions}
          value={row.motion}
          change={(motion) => edit({ ...row, motion })}
        />
        <Choice
          label="Owner"
          options={salesTeam}
          value={row.owner}
          change={(owner) => edit({ ...row, owner })}
        />
        <Choice
          label="Stage"
          options={stages}
          value={row.stage}
          change={(stage) => edit({ ...row, stage })}
        />
        <label className="grid gap-2 text-sm font-medium">
          Probability (%)
          <Input
            type="number"
            min={0}
            max={100}
            value={chance}
            onChange={(event) => setChance(event.target.value)}
          />
        </label>
        <DateChoice
          label="Start date"
          value={row.start}
          change={(start) => edit({ ...row, start })}
        />
        <DateChoice
          label="Close date"
          value={row.close}
          change={(close) => edit({ ...row, close })}
        />
      </div>
      <label className="grid gap-2 text-sm font-medium">
        Deal value (USD)
        <Input
          type="number"
          min={1}
          max={99999999}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
    </PeopleForm>
  );
}
