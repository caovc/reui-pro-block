// Original single-page composition around the existing ReUI invoice wizard's
// customer, calendar, line, notes and exact-currency summary controls.
import { useId, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Ellipsis,
  Megaphone,
  Percent,
  ReceiptText,
  Save,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { downloadFile } from "@/lib/download";
import { Summary } from "./wizard-invoice";
import { CustomerFields, LineFields, NotesFields } from "./wizard-invoice-fields";
import { newInvoice, type InvoiceDraft } from "./wizard-invoice-model";
import { previewInvoice, receiptText } from "./editor-invoice-model";

function EditorHeading({
  title,
  tag,
  description,
}: {
  title: string;
  tag: string;
  description: string;
}) {
  return (
    <div className="grid min-w-0 gap-1">
      <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold">
        {title}
        <Badge variant="secondary">{tag}</Badge>
      </h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
type DialogView = "feedback" | "review" | "complete";

export default function InvoiceEditor({ block }: { block: BlockMeta }) {
  const id = useId();
  const [draft, setDraft] = useState(newInvoice);
  const [saved, setSaved] = useState<InvoiceDraft | null>(null);
  const [closed, setClosed] = useState(false);
  const [validate, setValidate] = useState(false);
  const [dialog, setDialog] = useState<DialogView | null>(null);
  const [feedback, setFeedback] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const open = useRef<HTMLButtonElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  const preview = previewInvoice(draft);
  const { totals } = preview;
  const receipt = dialog && dialog !== "feedback" ? receiptText(draft) : null;
  const state = saved === draft ? "Saved" : "Draft";
  function update(changes: Partial<InvoiceDraft>) {
    setDraft((current) => ({ ...current, ...changes }));
  }
  function save() {
    setSaved(draft);
    toast.success("Draft saved in this preview");
  }
  function resume(next: InvoiceDraft) {
    setClosed(false);
    setValidate(false);
    setDraft(next);
    requestAnimationFrame(() => primary.current?.focus());
  }
  function showFeedback(button: HTMLElement | null) {
    origin.current = button;
    setDialog("feedback");
  }
  function review() {
    setValidate(true);
    if (preview.error) {
      toast.error(preview.error);
      requestAnimationFrame(() => {
        const target =
          panel.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
          panel.current?.querySelector<HTMLElement>('[aria-label="Invoice discount percentage"]');
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "center" });
      });
      return;
    }
    origin.current = primary.current;
    setDialog("review");
  }
  if (closed)
    return (
      <section className="reui-reference flex min-h-svh flex-wrap items-center justify-center gap-3 p-4">
        <Button ref={open} onClick={() => resume(draft)}>
          Resume editing
        </Button>
        {saved && (
          <Button variant="outline" onClick={() => resume(saved)}>
            Open saved draft
          </Button>
        )}
        <Button variant="outline" onClick={() => resume(newInvoice())}>
          New invoice
        </Button>
      </section>
    );
  return (
    <TooltipProvider>
      <div className="reui-reference min-h-svh min-w-0">
        <header className="sticky top-0 z-20 flex h-14 min-w-0 items-center gap-2 border-b bg-background px-4 max-[420px]:gap-1 max-[420px]:px-2">
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Close invoice editor"
            onClick={() => {
              setClosed(true);
              requestAnimationFrame(() => open.current?.focus());
            }}
          >
            <X />
          </Button>
          <Separator orientation="vertical" className="mx-1 h-4! max-[350px]:hidden" />
          <h1 className="min-w-0 truncate text-base font-medium max-[350px]:text-sm">
            Create invoice
          </h1>
          <Badge variant="warning-light" className="hidden sm:inline-flex">
            {state}
          </Badge>
          <div className="ml-auto hidden items-center gap-2 sm:flex">
            <Button variant="ghost" onClick={(event) => showFeedback(event.currentTarget)}>
              <Megaphone />
              Feedback
            </Button>
            <Button variant="outline" onClick={save}>
              <Save />
              Save draft
            </Button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                ref={more}
                className="ml-auto sm:hidden"
                aria-label="Invoice actions"
                variant="ghost"
                size="icon-sm"
              >
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="reui-reference" align="end">
              <DropdownMenuGroup>
                <DropdownMenuItem onSelect={save}>
                  <Save />
                  Save draft
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => requestAnimationFrame(() => showFeedback(more.current))}
                >
                  <Megaphone />
                  Feedback
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button ref={primary} onClick={review} className="max-[350px]:px-2">
            <Send className="max-[350px]:hidden" />
            Send invoice
          </Button>
        </header>
        <div
          ref={panel}
          className="mx-auto min-w-0 max-w-[66rem] px-4 py-7 sm:py-9 max-[350px]:px-2"
        >
          <Card
            role="region"
            aria-label={block.name}
            className="min-w-0 gap-0 py-0 [--card-spacing:--spacing(6)] max-sm:[--card-spacing:--spacing(5)] max-[350px]:[--card-spacing:--spacing(4)]"
          >
            <CardHeader className="items-center border-b py-5">
              <CardTitle>Invoice Details</CardTitle>
              <CardDescription>Customer, terms, items, and payment notes.</CardDescription>
              <CardAction className="flex items-center gap-1.5 self-center">
                <Badge variant="warning-light">
                  <ReceiptText />
                  {state}
                </Badge>
                <Badge className="hidden sm:inline-flex" variant="outline">
                  {draft.currency}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="grid min-w-0 grid-cols-1 gap-7 py-6 text-sm">
              <div className="min-w-0 md:[&>div>section:last-child]:grid-cols-3">
                <CustomerFields draft={draft} update={update} validate={validate} />
              </div>
              <Separator />
              <section
                aria-label="Line items"
                className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto] [&>div:last-child]:contents [&>div:last-child>*]:col-span-full [&>div:last-child>button]:row-start-2 [&>div:last-child>button]:justify-self-start sm:[&>div:last-child>button]:col-start-2 sm:[&>div:last-child>button]:row-start-1 sm:[&>div:last-child>button]:justify-self-end"
              >
                <EditorHeading
                  title="Line Items"
                  tag={draft.lines.length + (draft.lines.length === 1 ? " item" : " items")}
                  description="Products, services, quantity, tax, and amount."
                />
                <LineFields draft={draft} update={update} />
              </section>
              <Separator />
              <section className="grid min-w-0 gap-5">
                <EditorHeading
                  title="Notes"
                  tag="Optional"
                  description="Customer-facing memo and payment footer."
                />
                <NotesFields draft={draft} update={update} />
              </section>
            </CardContent>
            <footer className="grid min-w-0 gap-5 border-t bg-muted/40 px-(--card-spacing) py-5 md:grid-cols-[minmax(0,1fr)_21rem]">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="focus-light">
                    <CheckCircle2 />
                    Local preview
                  </Badge>
                  <Badge variant="outline">
                    {preview.error ? "Check details" : "Ready to review"}
                  </Badge>
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  Use sample details only. Sending is simulated in this tab.
                  <br />
                  Totals update as items, taxes, and discounts change.
                </p>
              </div>
              <div className="relative min-w-0 overflow-hidden rounded-lg bg-linear-to-bl from-amber-300/30 via-amber-100/10 to-amber-500/5 [&>div]:relative [&_dl]:bg-background/90">
                <Percent
                  aria-hidden
                  className="pointer-events-none absolute -right-4 -top-8 size-48 -rotate-12 text-amber-400/20"
                />
                <Summary
                  draft={draft}
                  totals={totals}
                  change={(discount) => update({ discount })}
                />
              </div>
            </footer>
          </Card>
        </div>
        <Dialog
          open={dialog !== null}
          onOpenChange={(visible) => {
            if (!visible) setDialog(null);
          }}
        >
          <DialogContent
            className="reui-reference max-h-[90svh] gap-4 overflow-y-auto"
            onCloseAutoFocus={(event) => {
              if (origin.current?.isConnected) {
                event.preventDefault();
                origin.current.focus();
              }
            }}
          >
            {dialog === "feedback" ? (
              <>
                <DialogHeader>
                  <DialogTitle>Invoice feedback</DialogTitle>
                  <DialogDescription>
                    Notes stay in this tab. Nothing is submitted.
                  </DialogDescription>
                </DialogHeader>
                <Field>
                  <FieldLabel htmlFor={id}>Feedback</FieldLabel>
                  <Textarea
                    id={id}
                    value={feedback}
                    onChange={(event) => setFeedback(event.target.value)}
                    maxLength={1000}
                  />
                </Field>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setFeedback("")}>
                    Clear note
                  </Button>
                  <Button onClick={() => setDialog(null)}>Done</Button>
                </DialogFooter>
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle>
                    {dialog === "complete" ? "Demo invoice complete" : "Review invoice"}
                  </DialogTitle>
                  <DialogDescription>
                    No email, payment link or transaction is created.
                  </DialogDescription>
                </DialogHeader>
                <pre className="max-h-80 min-w-0 overflow-auto rounded-lg border bg-muted/30 p-3 font-sans text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">
                  {receipt}
                </pre>
                <DialogFooter className="flex-wrap">
                  <Button variant="outline" onClick={() => setDialog(null)}>
                    {dialog === "complete" ? "Back to editor" : "Cancel"}
                  </Button>
                  {dialog === "complete" ? (
                    <Button onClick={() => receipt && downloadFile("invoice-preview.txt", receipt)}>
                      <Download />
                      Download preview
                    </Button>
                  ) : (
                    <Button disabled={!receipt} onClick={() => setDialog("complete")}>
                      Simulate send
                    </Button>
                  )}
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
