export const fieldLabels = {
  due: "Due Date",
  status: "Status",
  priority: "Priority",
  form: "Form",
  tags: "Tags",
  sla: "SLA",
  source: "Source",
  channel: "Channel",
  category: "Category",
  owners: "Owners",
  updates: "Updates",
} as const;
export type TicketField = keyof typeof fieldLabels;
export const ticketFields = Object.keys(fieldLabels) as TicketField[];

export function newTicket() {
  return {
    due: new Date(2026, 11, 30),
    status: "Open",
    priority: "Medium",
    form: "Workspace Access",
    tags: ["billing", "risk"],
    sla: true,
    source: "Customer Portal",
    channel: "identity-access",
    category: "Access Request",
    owners: ["maya", "leo"],
    updates: true,
  };
}
export type Ticket = ReturnType<typeof newTicket>;
export type TicketEditor = { saved: Ticket; edits: Partial<Ticket>; updated: boolean };

export function ticketError(field: TicketField, edits: Partial<Ticket>) {
  if (
    field === "channel" &&
    edits.channel !== undefined &&
    !/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(edits.channel.trim())
  )
    return "Enter a channel name with letters, numbers, dashes or underscores.";
}

export function pendingFields({ saved, edits }: TicketEditor) {
  return ticketFields.filter((field) => {
    const draft = edits[field];
    if (draft === undefined) return false;
    const previous = saved[field];
    if (Array.isArray(draft) && Array.isArray(previous))
      return draft.length !== previous.length || draft.some((value) => !previous.includes(value));
    if (draft instanceof Date && previous instanceof Date)
      return draft.getTime() !== previous.getTime();
    if (typeof draft === "string") return draft.trim() !== previous;
    return draft !== previous;
  });
}

export function closeTicketEdits(
  editor: TicketEditor,
  fields: TicketField[],
  save: boolean,
): TicketEditor {
  if (save && fields.some((key) => ticketError(key, editor.edits))) return editor;
  const edits = { ...editor.edits };
  const saved = { ...editor.saved };
  let updated = editor.updated;
  for (const key of fields) {
    const value = edits[key];
    if (value === undefined) continue;
    if (save) {
      Object.assign(saved, { [key]: typeof value === "string" ? value.trim() : value });
      updated = true;
    }
    delete edits[key];
  }
  return { saved, edits, updated };
}
