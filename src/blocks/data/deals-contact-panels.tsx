import { useState } from "react";
import { Calendar, FileText, Headphones, Mail, Sparkles, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Choice } from "./grid-advanced-shared";
import { DirectoryDetails, DetailRows } from "./members-details";
import { DirectoryStatus, Initials, PeopleForm, type ReturnPoint } from "./members-controls";
import {
  contactOwners,
  dealAmount,
  stages,
  type Contact,
  type ContactAction,
  type NewContact,
  type Stage,
} from "./deals-contacts-model";

export function Lifecycle({ stage }: { stage: Stage }) {
  return (
    <DirectoryStatus
      color={
        {
          Customer: "bg-success",
          Opportunity: "bg-warning",
          MQL: "bg-info",
          SQL: "bg-violet-500",
          Lead: "bg-muted-foreground",
        }[stage]
      }
    >
      {stage}
    </DirectoryStatus>
  );
}
export function Activity({ person, detail = false }: { person: Contact; detail?: boolean }) {
  const Icon = {
    Call: Headphones,
    Meeting: Calendar,
    Email: Mail,
    Automation: Sparkles,
    Note: FileText,
    Added: UserPlus,
  }[person.activity];
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
      <Icon className="size-3.5" />
      {detail && (
        <>
          {person.activity}
          <span className="size-1 rounded-full bg-muted-foreground/35" />
        </>
      )}
      {person.when}
    </span>
  );
}
export function ContactOwner({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Initials size="sm" name={name} />
      {name}
    </span>
  );
}

export function ContactDetails({
  person,
  controls,
  log,
}: {
  person: Contact;
  controls: ReturnPoint;
  log: () => void;
}) {
  return (
    <DirectoryDetails
      title={person.name}
      description={person.account}
      controls={controls}
      status={
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Lifecycle stage={person.stage} />
          <Activity person={person} detail />
        </div>
      }
      actions={
        <Button className="w-full" onClick={log}>
          <Mail />
          Log Email
        </Button>
      }
    >
      <section className="grid min-w-0 gap-3 p-4" aria-label="Contact">
        <h3 className="font-semibold">Contact</h3>
        <DetailRows
          rows={[
            ["Email", person.email],
            ["Account", person.account],
            ["Owner", <ContactOwner key="owner" name={person.owner} />],
            [
              "Open deals",
              person.deals.length ? person.deals.length + " · " + dealAmount(person) : "No deals",
            ],
          ]}
        />
        {person.lists.length > 0 && <DetailRows rows={[["Lists", person.lists.join(", ")]]} />}
      </section>
      {person.emails.length > 0 && (
        <section className="grid gap-3 border-t p-4" aria-label="Logged emails">
          <h3 className="font-semibold">Logged emails</h3>
          {person.emails.map((email, index) => (
            <div key={index} className="wrap-anywhere">
              <p>{email.subject}</p>
              <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{email.note}</p>
            </div>
          ))}
        </section>
      )}
    </DirectoryDetails>
  );
}

type EditorProps = { controls: ReturnPoint; apply: (action: ContactAction) => string };
export function ContactForm({
  apply,
  controls,
}: {
  controls: ReturnPoint;
  apply: EditorProps["apply"];
}) {
  const [draft, setDraft] = useState<NewContact>({
    name: "",
    email: "",
    account: "",
    stage: "Lead",
    owner: contactOwners[0],
  });
  const [error, setError] = useState("");
  function patch(values: Partial<NewContact>) {
    setError("");
    setDraft({ ...draft, ...values });
  }
  return (
    <PeopleForm
      title="Add Contact"
      description="Create a local demo contact. Use an example email address."
      accept="Add Contact"
      controls={controls}
      error={error}
      submit={() => setError(apply({ kind: "new", person: draft }))}
    >
      <Field>
        <FieldLabel htmlFor="contact-name">Full name</FieldLabel>
        <Input
          autoComplete="off"
          id="contact-name"
          value={draft.name}
          maxLength={80}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="contact-email">Email</FieldLabel>
        <Input
          autoComplete="off"
          id="contact-email"
          type="email"
          placeholder="casey@birch.example"
          value={draft.email}
          onChange={(event) => patch({ email: event.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="contact-account">Account</FieldLabel>
        <Input
          autoComplete="off"
          id="contact-account"
          value={draft.account}
          maxLength={80}
          onChange={(event) => patch({ account: event.target.value })}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldTitle>Owner</FieldTitle>
          <Choice
            className="w-full"
            label="Owner"
            options={contactOwners}
            value={draft.owner}
            onChange={(owner) => patch({ owner })}
          />
        </Field>
        <Field>
          <FieldTitle>Lifecycle</FieldTitle>
          <Choice
            className="w-full"
            label="Lifecycle"
            options={[...stages]}
            value={draft.stage}
            onChange={(value) => patch({ stage: value as Stage })}
          />
        </Field>
      </div>
    </PeopleForm>
  );
}
export function LogEmail({ person, apply, controls }: EditorProps & { person: Contact }) {
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  return (
    <PeopleForm
      title="Log Email"
      description={
        "Record a past conversation with " + person.name + " locally. No message will be sent."
      }
      controls={controls}
      accept="Log Email"
      error={error}
      submit={() => setError(apply({ kind: "log", id: person.id, subject, note }))}
    >
      <Field>
        <FieldLabel htmlFor="email-subject">Subject</FieldLabel>
        <Input
          id="email-subject"
          value={subject}
          maxLength={100}
          onChange={(event) => {
            setError("");
            setSubject(event.target.value);
          }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="email-notes">Notes</FieldLabel>
        <Textarea
          id="email-notes"
          value={note}
          maxLength={500}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
    </PeopleForm>
  );
}
export function ChooseList({
  lists,
  ids,
  apply,
  controls,
}: EditorProps & { lists: string[]; ids: string[] }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  return (
    <PeopleForm
      title="Add to list"
      description={
        "Choose a local list for " +
        ids.length +
        " selected " +
        (ids.length === 1 ? "contact." : "contacts.")
      }
      controls={controls}
      accept="Add to list"
      error={error}
      submit={() => setError(apply({ kind: "list", name, ids }))}
    >
      <Field>
        <FieldLabel htmlFor="contact-list">List name</FieldLabel>
        <Input
          id="contact-list"
          value={name}
          maxLength={48}
          onChange={(event) => {
            setError("");
            setName(event.target.value);
          }}
        />
      </Field>
      {!!lists.length && (
        <div role="group" aria-label="Existing lists" className="flex flex-wrap gap-2">
          {lists.map((list) => (
            <Button
              type="button"
              className="max-w-full"
              variant="outline"
              key={list}
              onClick={() => {
                setName(list);
                setError("");
              }}
            >
              <span className="truncate">{list}</span>
            </Button>
          ))}
        </div>
      )}
    </PeopleForm>
  );
}
export function ManualEmail({ person, controls }: { person: Contact; controls: ReturnPoint }) {
  return (
    <PeopleForm
      title="Copy Email"
      description="Clipboard unavailable. Select and copy this address."
      controls={controls}
      accept="Done"
      submit={controls.close}
    >
      <Input
        readOnly
        aria-label="Contact email"
        onFocus={(event) => event.currentTarget.select()}
        value={person.email}
      />
    </PeopleForm>
  );
}
