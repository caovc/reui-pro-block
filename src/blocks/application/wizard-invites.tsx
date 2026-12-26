import { CircleCheck, Plus, Trash2 } from "lucide-react";
import { useRef } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { BlockMeta } from "@/data/types";
import {
  expirations,
  invitationIssue,
  inviteRoles,
  newBatch,
  reviewBatch,
  type Invitee,
  type BatchReview,
} from "./wizard-invites-model";
import { InviteReview, InviteSummary } from "./wizard-invites-review";
import { useLocalWizard } from "./wizard-vendor-flow";
import { WizardFrame } from "./wizard-vendor-frame";

const steps = [
  { title: "Members", hint: "Add emails and roles." },
  { title: "Delivery", hint: "Set message and expiry." },
  { title: "Review", hint: "Send the invite batch." },
];

function useInvitations() {
  return useLocalWizard(newBatch, invitationIssue, 1, 700);
}

type InviteEditor = ReturnType<typeof useInvitations> & { review: BatchReview };

function MemberList({ draft, review, update, field, focusField }: InviteEditor) {
  const nextId = useRef(1 + Math.max(0, ...draft.members.map(({ id }) => id)));

  function change(id: number, patch: Partial<Invitee>) {
    update({
      members: draft.members.map((member) => (member.id === id ? { ...member, ...patch } : member)),
    });
  }

  function add() {
    const id = nextId.current++;
    update({ members: [...draft.members, { id, email: "", role: "" }] });
    focusField("email-" + id);
  }

  function remove(index: number) {
    const members = draft.members.filter((_, i) => i !== index);
    update({ members });
    const next = members[index] ?? members[index - 1];
    focusField(next ? "email-" + next.id : "add");
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <header className="mb-2 space-y-1">
        <h2 className="text-base font-semibold">Invite Members</h2>
        <p className="text-muted-foreground">Enter each teammate's email and starting role.</p>
      </header>
      <div className="min-w-0 overflow-hidden rounded-lg border">
        <Table aria-label="Invite members" className="table-fixed max-sm:block">
          <TableHeader className="max-sm:hidden">
            <TableRow className="bg-muted/40 [&_th]:h-8 [&_th]:text-xs [&_th]:text-muted-foreground">
              <TableHead className="pl-4">Email</TableHead>
              <TableHead className="w-[26%]">Role</TableHead>
              <TableHead className="w-32">Status</TableHead>
              <TableHead className="w-14">
                <span className="sr-only">Remove</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="max-sm:block">
            {draft.members.map((member, index) => {
              const { id, email, role } = member;
              const status = review.members[index].status;
              const emailProps = field("email-" + id);
              const roleProps = field("role-" + id);
              return (
                <TableRow
                  key={id}
                  className="hover:bg-transparent max-sm:grid max-sm:grid-cols-1 max-sm:gap-4 max-sm:p-4 max-sm:[&_td]:min-w-0 max-sm:[&_td]:p-0 sm:[&_td]:py-3"
                >
                  <TableCell className="sm:pl-4">
                    <Field className="min-w-0">
                      <FieldLabel className="sm:sr-only" htmlFor={emailProps.id}>
                        Work email
                      </FieldLabel>
                      <Input
                        {...emailProps}
                        aria-label={"Work email " + (index + 1)}
                        aria-invalid={status === "Invalid email" || status === "Duplicate email"}
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        placeholder="name@company.com"
                        onChange={(event) => change(id, { email: event.target.value })}
                      />
                    </Field>
                  </TableCell>
                  <TableCell>
                    <Field className="min-w-0">
                      <FieldLabel className="sm:sr-only" htmlFor={roleProps.id}>
                        Role
                      </FieldLabel>
                      <Select value={role} onValueChange={(value) => change(id, { role: value })}>
                        <SelectTrigger
                          {...roleProps}
                          aria-label={"Role " + (index + 1)}
                          aria-invalid={status === "Needs role"}
                          className="w-full min-w-0"
                        >
                          <SelectValue placeholder="Choose role" />
                        </SelectTrigger>
                        <SelectContent>
                          {inviteRoles.map(({ name }) => (
                            <SelectItem key={name} value={name}>
                              {name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </TableCell>
                  <TableCell aria-live="polite">
                    <Badge variant={status === "Ready" ? "success-outline" : "warning-outline"}>
                      {status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right sm:pr-4">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={"Remove " + (email.trim() || "member " + (index + 1))}
                      onClick={() => remove(index)}
                    >
                      <Trash2 />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {!draft.members.length && (
              <TableRow className="max-sm:block">
                <TableCell
                  colSpan={4}
                  className="p-4 text-center whitespace-normal text-muted-foreground max-sm:block"
                >
                  Add a member to start this batch.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Button
        type="button"
        variant="outline"
        className="justify-self-end"
        {...field("add")}
        onClick={add}
      >
        <Plus />
        Add member
      </Button>
    </div>
  );
}

function Delivery({ draft, field, update, review }: InviteEditor) {
  const layout =
    "min-w-0 gap-3 p-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-center md:gap-4";
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-4">
        <header className="space-y-1">
          <h2 className="text-base font-semibold">Set Invite Delivery</h2>
          <p className="text-muted-foreground">Confirm the sender, expiration, and email note.</p>
        </header>
        <div className="divide-y rounded-lg border">
          <Field className={layout}>
            <div className="space-y-1">
              <FieldLabel htmlFor={field("sender").id}>Sender</FieldLabel>
              <FieldDescription>Shown in the invitation email.</FieldDescription>
            </div>
            <Input
              {...field("sender")}
              required
              maxLength={96}
              value={draft.sender}
              onChange={(event) => update({ sender: event.target.value })}
            />
          </Field>
          <Field className={layout}>
            <div className="space-y-1">
              <FieldLabel htmlFor={field("expires").id}>Expiration</FieldLabel>
              <FieldDescription>Unused links expire after this window.</FieldDescription>
            </div>
            <Select value={draft.expires} onValueChange={(expires) => update({ expires })}>
              <SelectTrigger {...field("expires")} aria-label="Expiration" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {expirations.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field className={layout}>
            <div className="space-y-1 self-start">
              <FieldLabel htmlFor={field("note").id}>Invite Note</FieldLabel>
              <FieldDescription>
                Keep it short. This appears below the access summary.
              </FieldDescription>
            </div>
            <Textarea
              {...field("note")}
              className="min-h-24 resize-y"
              maxLength={500}
              value={draft.note}
              onChange={(event) => update({ note: event.target.value })}
            />
          </Field>
        </div>
      </div>
      <InviteSummary draft={draft} review={review} />
    </div>
  );
}

export default function TeamInvitations({ block }: { block: BlockMeta }) {
  const editor = useInvitations();
  const { flow, draft } = editor;
  const review = reviewBatch(draft);
  return (
    <WizardFrame
      stacked
      name={block.name}
      title="Team Invitations"
      description="Prepare workspace access in this local demo."
      steps={steps}
      flow={flow}
      submitLabel="Send invites"
      resetLabel="New batch"
    >
      {flow.status === "complete" ? (
        <Alert role="status" variant="success">
          <CircleCheck />
          <AlertTitle>Invitations queued</AlertTitle>
          <AlertDescription>
            {review.ready} {review.ready === 1 ? "recipient" : "recipients"} in this local preview.
            No email was sent or access granted.
          </AlertDescription>
        </Alert>
      ) : flow.step === 1 ? (
        <MemberList {...editor} review={review} />
      ) : flow.step === 2 ? (
        <Delivery {...editor} review={review} />
      ) : (
        <InviteReview draft={draft} review={review} />
      )}
    </WizardFrame>
  );
}
