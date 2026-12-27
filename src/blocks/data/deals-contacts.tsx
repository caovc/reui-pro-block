import { useState } from "react";
import { Copy, Eye, Mail, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import type { BlockProps } from "@/data/types";
import { integrationArtwork, svgImage } from "@/lib/demo-artwork";
import { Choice } from "./grid-advanced-shared";
import { ConfirmPeople, PeopleMenu } from "./members-controls";
import { usePeoplePanel, useDirectory } from "./members-state";
import { DirectoryGrid } from "./members-grid";
import { labelOptions } from "./members-people-model";
import {
  changeContacts,
  contacts,
  contactOwners,
  dealAmount,
  contactAccounts,
  contactLists,
  openValue,
  stages,
  type Contact,
  type ContactAction,
} from "./deals-contacts-model";
import {
  ContactDetails,
  ContactForm,
  Activity,
  Lifecycle,
  ContactOwner,
  ChooseList,
  LogEmail,
  ManualEmail,
} from "./deals-contact-panels";

const palette = ["#315adb", "#c4502f", "#1d2635", "#16755c", "#0b78c0", "#5f42c4", "#0d7995"];
function Account({ account }: { account: string }) {
  const letter = account.match(/[a-z0-9]/i)?.[0].toUpperCase() ?? "•";
  const color = palette[letter.charCodeAt(0) % palette.length];
  return (
    <span className="flex min-w-0 items-center gap-2.5 font-medium">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border">
        <img className="size-4" alt="" src={svgImage(integrationArtwork(letter, color))} />
      </span>
      <span className="truncate" title={account}>
        {account}
      </span>
    </span>
  );
}

type Panel =
  | { kind: "details" | "log" | "delete" | "copy"; row: Contact }
  | { kind: "list" | "new" };
export default function ContactsDirectory(_props: BlockProps) {
  const state = useDirectory(contacts);
  const [owner, setOwner] = useState(contactOwners[0]);
  const { panel, show, controls, fallback } = usePeoplePanel<Panel>();
  const accounts = contactAccounts(state.rows);
  const lists = contactLists(state.rows);
  function apply(action: ContactAction) {
    const change = changeContacts(state.rows, action);
    if (!change.ok) return change.error;
    state.save(change.rows, action.kind === "new");
    controls.close();
    toast.success(change.message);
    return "";
  }
  function menu(row: Contact) {
    return (
      <PeopleMenu
        label={"Actions for " + row.name}
        actions={[
          {
            label: "View Details",
            icon: Eye,
            opensPanel: true,
            run: (from) => show({ kind: "details", row }, from),
          },
          {
            label: "Log Email",
            icon: Mail,
            opensPanel: true,
            run: (from) => show({ kind: "log", row }, from),
          },
          {
            label: "Copy Email",
            icon: Copy,
            copy: row.email,
            run: (from) => show({ kind: "copy", row }, from),
          },
          {
            label: "Delete",
            icon: Trash2,
            opensPanel: true,
            destructive: true,
            run: (from) => show({ kind: "delete", row }, from),
          },
        ]}
      />
    );
  }
  return (
    <>
      <DirectoryGrid
        contacts
        state={state}
        summary={[
          state.rows.length + (state.rows.length === 1 ? " contact" : " contacts"),
          accounts.length + (accounts.length === 1 ? " account" : " accounts"),
        ]}
        action={
          <Button ref={fallback} onClick={(event) => show({ kind: "new" }, event.currentTarget)}>
            <UserPlus />
            Add Contact
          </Button>
        }
        view={(row, from) => show({ kind: "details", row }, from)}
        menu={menu}
        fields={[
          { id: "email", label: "Email", icon: <Mail />, type: "text" },
          { id: "account", label: "Account", type: "select", options: labelOptions(accounts) },
          { id: "owner", label: "Owner", type: "select", options: labelOptions(contactOwners) },
          { id: "stage", label: "Lifecycle", type: "select", options: labelOptions(stages) },
          ...(lists.length
            ? [
                {
                  id: "lists",
                  label: "List",
                  type: "multiselect" as const,
                  options: labelOptions(lists),
                },
              ]
            : []),
        ]}
        entry={(row) => ({
          account: row.account,
          owner: row.owner,
          stage: row.stage,
          lists: row.lists,
        })}
        columns={[
          {
            id: "account",
            header: "Account",
            accessorKey: "account",
            size: 180,
            cell: ({ row }) => <Account account={row.original.account} />,
          },
          {
            id: "owner",
            header: "Owner",
            accessorKey: "owner",
            size: 160,
            cell: ({ row }) => <ContactOwner name={row.original.owner} />,
          },
          {
            id: "stage",
            header: "Lifecycle",
            accessorKey: "stage",
            size: 130,
            cell: ({ row }) => <Lifecycle stage={row.original.stage} />,
          },
          {
            id: "activity",
            header: "Last Activity",
            accessorKey: "activity",
            size: 150,
            enableSorting: false,
            cell: ({ row }) => <Activity person={row.original} />,
          },
          {
            id: "deals",
            header: "Open Deals",
            accessorFn: openValue,
            size: 100,
            cell: ({ row }) =>
              row.original.deals.length ? (
                <div>
                  <p className="font-semibold">{dealAmount(row.original)}</p>
                  <p className="text-xs text-muted-foreground">{row.original.deals.length} open</p>
                </div>
              ) : (
                <span className="text-muted-foreground">No deals</span>
              ),
          },
        ]}
        bulk={
          <>
            <div className="me-auto flex flex-wrap items-center gap-2">
              <Badge variant="invert-light">Group actions</Badge>
              <Badge variant="outline">{state.selected.length} selected</Badge>
              <span className="text-muted-foreground">Assign an owner or add to a list.</span>
            </div>
            <Choice
              label="Assign owner"
              options={contactOwners}
              value={owner}
              onChange={setOwner}
              className="w-47.5 max-sm:flex-1"
            />
            <Button
              variant="outline"
              onClick={() => {
                state.select([]);
                fallback.current?.focus();
              }}
            >
              Deselect
            </Button>
            <Button
              variant="outline"
              onClick={(event) => show({ kind: "list" }, event.currentTarget)}
            >
              Add to list
            </Button>
            <Button
              onClick={() => {
                const error = apply({ kind: "owner", ids: state.selection, owner });
                if (error) toast.error(error);
                else fallback.current?.focus();
              }}
            >
              Assign owner
            </Button>
          </>
        }
      />
      {panel?.kind === "details" && (
        <ContactDetails
          controls={controls}
          person={panel.row}
          log={() => show({ kind: "log", row: panel.row })}
        />
      )}
      {panel?.kind === "new" && <ContactForm controls={controls} apply={apply} />}
      {panel?.kind === "list" && (
        <ChooseList controls={controls} ids={state.selection} lists={lists} apply={apply} />
      )}
      {panel?.kind === "log" && <LogEmail controls={controls} person={panel.row} apply={apply} />}
      {panel?.kind === "copy" && <ManualEmail controls={controls} person={panel.row} />}
      {panel?.kind === "delete" && (
        <ConfirmPeople
          controls={controls}
          title="Delete contact"
          description={
            "Remove " + panel.row.name + " and their activity from the local contact list?"
          }
          accept="Delete"
          onAccept={() => apply({ kind: "delete", id: panel.row.id })}
        />
      )}
    </>
  );
}
