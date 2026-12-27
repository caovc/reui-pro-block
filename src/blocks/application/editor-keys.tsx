// ReUI c-frame-1, c-code-block-1, c-input-group-1 and c-alert-2.
// Key values are deterministic local examples. No real key is requested.
import { useRef, useState } from "react";
import { Code, Copy, Eye, EyeOff, Plus, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@/components/reui/code-block/code-block";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CopyValue } from "./technical-inspector";
import { ConfirmExampleChange, CreateExampleKey } from "./editor-keys-dialog";
import {
  addedKey,
  applyKeyChange,
  defaultKeys,
  environmentText,
  keyPreview,
  keyValue,
  stacks,
  type ExampleKey,
  type KeyForm,
  type Stack,
} from "./editor-keys-model";

function Environment({ rows, announce }: { rows: ExampleKey[]; announce: (text: string) => void }) {
  const [stack, setStack] = useState<Stack>("Next.js");
  const text = environmentText(stack, rows);
  function unavailable() {
    announce("Clipboard unavailable. Select the example text to copy it.");
  }
  return (
    <Frame className="min-w-0">
      <FrameHeader className="flex flex-row flex-wrap items-center justify-between gap-3 px-3 py-1.5">
        <div className="min-w-0 space-y-0.5">
          <FrameTitle>Quick Copy</FrameTitle>
          <FrameDescription>Choose a stack and copy the example settings.</FrameDescription>
        </div>
        <div className="flex w-full min-w-0 items-center sm:w-auto">
          <Select
            value={stack}
            onValueChange={(next) => {
              const choice = stacks.find((item) => item === next);
              if (choice) {
                setStack(choice);
                announce("");
              }
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label="Select framework stack"
              className="min-w-0 flex-1 rounded-r-none sm:w-48 sm:flex-auto"
            >
              <Code className="size-4 text-muted-foreground" />
              <SelectValue className="mr-auto" />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectGroup>
                {stacks.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <CodeBlockCopyButton
            key={text}
            labels={{ copy: "Copy environment snippet" }}
            value={text}
            position="inline"
            variant="outline"
            size="sm"
            className="-ml-px h-8 rounded-l-none"
            onCopy={() => announce("Example settings copied for " + stack + ".")}
            onClickCapture={() => {
              if (!navigator.clipboard?.writeText) unavailable();
            }}
            onCopyError={unavailable}
          >
            <Copy />
            Copy
          </CodeBlockCopyButton>
        </div>
      </FrameHeader>
      <FramePanel fit className="min-w-0 p-0">
        <CodeBlock
          code={text}
          language="bash"
          showLineNumbers
          label="Example environment"
          className="dark min-w-0 rounded-lg bg-neutral-900 text-neutral-100"
        >
          <CodeBlockContent preserveLineBreaks />
        </CodeBlock>
      </FramePanel>
    </Frame>
  );
}

function KeyRow({
  row,
  apply,
  announce,
}: {
  row: ExampleKey;
  apply: (action: "rotate" | "revoke") => void;
  announce: (text: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const privateExample = row.kind !== "publishable";
  const label = row.name;
  const full = keyValue(row);
  return (
    <li className="grid min-w-0 items-center gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,46%)]">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 font-medium wrap-anywhere">{label}</h3>
          <Badge
            size="sm"
            variant={
              row.status === "Active"
                ? "success-light"
                : row.status === "Rotating"
                  ? "warning-light"
                  : "info-light"
            }
          >
            {row.status}
          </Badge>
        </div>
        <p className="text-muted-foreground wrap-anywhere">
          {row.owners.join(", ")} · {row.environment} · {row.stack}
        </p>
        {row.id > 4 && (
          <p className="text-xs text-muted-foreground">
            {row.scopes.join(", ")} · {row.expiration}
          </p>
        )}
      </div>
      <div className="min-w-0 space-y-1.5">
        <InputGroup className="h-8 min-w-0">
          <InputGroupInput
            aria-label={label + " value"}
            ref={input}
            readOnly
            autoComplete="off"
            value={visible ? full : keyPreview(row)}
            className="min-w-0 px-2.5 font-mono text-xs"
          />
          <InputGroupAddon align="inline-end" className="gap-0.5 pr-1">
            <CopyValue
              label={"Copy " + label}
              value={full}
              onCopy={() => announce(label + " example copied.")}
              onCopyError={() => {
                setVisible(true);
                requestAnimationFrame(() => {
                  input.current?.focus();
                  input.current?.select();
                });
                announce("Clipboard unavailable. The example is selected for manual copying.");
              }}
            />
            {privateExample && (
              <>
                <InputGroupButton
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={(visible ? "Hide " : "Reveal ") + label}
                  aria-pressed={visible}
                  onClick={() => setVisible((value) => !value)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </InputGroupButton>
                <ConfirmExampleChange
                  row={row}
                  action="rotate"
                  apply={() => {
                    setVisible(false);
                    apply("rotate");
                  }}
                  trigger={
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label={"Rotate " + label}
                    >
                      <RefreshCw />
                    </Button>
                  }
                />
                <ConfirmExampleChange
                  row={row}
                  action="revoke"
                  apply={() => apply("revoke")}
                  trigger={
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label={"Revoke " + label}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 />
                    </Button>
                  }
                />
              </>
            )}
          </InputGroupAddon>
        </InputGroup>
        <p className="text-xs text-muted-foreground sm:text-right">
          {row.lastUsed === "Never" ? "Not used yet" : "Last used " + row.lastUsed}
        </p>
      </div>
    </li>
  );
}

export default function ExampleKeys() {
  const [rows, setRows] = useState(defaultKeys);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState(true);
  const nextId = useRef(defaultKeys.length + 1);
  const addTrigger = useRef<HTMLButtonElement>(null);
  function add(form: KeyForm) {
    const row = addedKey(form, nextId.current++);
    setRows((current) => [row, ...current]);
    setMessage(row.name + " created for this preview.");
  }
  function apply(row: ExampleKey, action: "rotate" | "revoke") {
    setRows((current) => applyKeyChange(current, row.id, action));
    setMessage(row.name + (action === "rotate" ? " rotated" : " revoked") + " in this preview.");
    if (action === "revoke") requestAnimationFrame(() => addTrigger.current?.focus());
  }
  return (
    <section
      aria-labelledby="example-api-keys"
      className="reui-reference min-h-svh px-4 py-6 text-sm sm:p-10"
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 id="example-api-keys" className="text-2xl font-semibold tracking-tight">
              API Keys
            </h1>
            <p className="text-muted-foreground">
              Manage demo keys and copy settings for your stack.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-muted-foreground">
              {rows.length} {rows.length === 1 ? "key" : "keys"}
            </span>
            <CreateExampleKey
              rows={rows}
              add={add}
              trigger={
                <Button type="button" size="sm">
                  <Plus />
                  Create Key
                </Button>
              }
            />
          </div>
        </header>
        <Environment rows={rows} announce={setMessage} />
        <Frame className="min-w-0">
          <FrameHeader className="flex flex-row flex-wrap items-center justify-between gap-3 px-3 py-1.5">
            <div className="space-y-0.5">
              <FrameTitle>Keys</FrameTitle>
              <FrameDescription>Copy, reveal, rotate, or revoke workspace keys.</FrameDescription>
            </div>
            <CreateExampleKey
              rows={rows}
              add={add}
              trigger={
                <Button ref={addTrigger} type="button" size="sm" variant="outline">
                  <Plus />
                  Add Key
                </Button>
              }
            />
          </FrameHeader>
          <FramePanel fit className="min-w-0 p-0">
            <ul aria-label="Workspace keys" className="divide-y">
              {rows.map((row) => (
                <KeyRow
                  key={row.id}
                  row={row}
                  apply={(action) => apply(row, action)}
                  announce={setMessage}
                />
              ))}
            </ul>
          </FramePanel>
        </Frame>
        {notice && (
          <Frame>
            <FramePanel fit className="p-0">
              <Alert variant="destructive" role="note" className="rounded-lg">
                <ShieldAlert />
                <AlertTitle>Keep secret keys server-side</AlertTitle>
                <AlertDescription>
                  Rotate a key if it appears in client code, logs, or shared screenshots.
                </AlertDescription>
                <AlertAction>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="bg-destructive/10 text-destructive"
                    onClick={() => {
                      setNotice(false);
                      addTrigger.current?.focus();
                    }}
                  >
                    Dismiss
                  </Button>
                </AlertAction>
              </Alert>
            </FramePanel>
          </Frame>
        )}
        <p role="status" className="text-xs text-muted-foreground wrap-anywhere empty:sr-only">
          {message}
        </p>
      </div>
    </section>
  );
}
