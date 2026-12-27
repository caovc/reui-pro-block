// InputGroup layout adapted from ReUI free c-input-group-12/16/18/26.
// Copyright (c) 2025 Keenthemes Inc. MIT, see components/reui/REUI-LICENSE.txt.
import { useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  CornerDownLeft,
  FileCode,
  RotateCw,
} from "lucide-react";
import { useCopyToClipboard } from "@/blocks/application/empty-variants/team-setup/free/use-copy-to-clipboard";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { demoAvatar } from "@/lib/demo-artwork";
import { LaunchAction, LaunchRating } from "./launch-actions";
import { exampleScript, models, scriptPreview } from "./spotlight-editor-model";

const reviewers = [
  "Sam Chan",
  "Elena Ray",
  "Lee Rowan",
  "Gia Ross",
  "Miles Cox",
  "Max Lowe",
  "Dana Ortega",
];

function Script() {
  const editor = useRef<HTMLTextAreaElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const [script, setScript] = useState(exampleScript);
  const [model, setModel] = useState("");
  const [result, setResult] = useState<ReturnType<typeof scriptPreview>>();
  const [notice, setNotice] = useState("");
  const { copyToClipboard, isCopied } = useCopyToClipboard({
    onCopy() {
      if (script === editor.current?.value) setNotice("Code copied.");
    },
  });

  function edit(text: string) {
    setScript(text);
    setResult(undefined);
    setNotice("");
  }
  function run() {
    const preview = scriptPreview(script, model);
    setResult(preview);
    setNotice("");
    if (preview.field === "script") editor.current?.focus();
    if (preview.field === "model") menu.current?.focus();
  }
  function copy() {
    // The editor must copy exactly as typed, including notation comments.
    setNotice("Select the code and press Ctrl+C or ⌘C to copy it.");
    if (!navigator.clipboard?.writeText) {
      editor.current?.focus();
      editor.current?.select();
    } else copyToClipboard(script);
  }
  return (
    <Field className="max-w-md gap-2 text-start">
      <InputGroup>
        <InputGroupAddon align="block-start" className="border-b">
          <InputGroupText>
            <FileCode aria-hidden="true" /> script.js
          </InputGroupText>
          <InputGroupButton
            aria-label="Reset code"
            size="icon-xs"
            className="ms-auto"
            onClick={() => {
              edit(exampleScript);
              setNotice("Example restored.");
              editor.current?.focus();
            }}
          >
            <RotateCw />
          </InputGroupButton>
          <InputGroupButton aria-label="Copy code" size="icon-xs" disabled={!script} onClick={copy}>
            {isCopied && notice === "Code copied." ? <Check /> : <Copy />}
          </InputGroupButton>
        </InputGroupAddon>
        <InputGroupTextarea
          ref={editor}
          aria-label="Editable example script"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          dir="ltr"
          className="max-h-72 min-h-19 text-sm"
          placeholder={exampleScript}
          value={script}
          aria-invalid={result?.field === "script"}
          onChange={(event) => edit(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              (event.ctrlKey || event.metaKey) &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              run();
            }
          }}
        />
        <InputGroupAddon align="block-end" className="border-t">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <InputGroupButton
                ref={menu}
                aria-label="AI model"
                variant="outline"
                aria-invalid={result?.field === "model"}
                className="max-w-[75%] gap-1"
              >
                <span className="truncate">{model || "AI Model"}</span>
                <ChevronDown />
              </InputGroupButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="reui-reference min-w-44">
              <DropdownMenuRadioGroup
                value={model}
                onValueChange={(name) => {
                  setModel(name);
                  setResult(undefined);
                  setNotice("");
                }}
              >
                {models.map((name) => (
                  <DropdownMenuRadioItem key={name} value={name}>
                    {name}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <InputGroupButton
            variant="default"
            className="ms-auto gap-1"
            aria-keyshortcuts="Control+Enter Meta+Enter"
            onClick={run}
          >
            Run <CornerDownLeft aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      {result?.error && <FieldError>{result.error}</FieldError>}
      {result && !result.error && (
        <div role="status" className="grid gap-1 rounded-lg border bg-muted/40 p-3 text-sm">
          <strong className="font-medium">
            {result.model} · {result.lines} {result.lines === 1 ? "line" : "lines"}
          </strong>
          {result.output === null ? (
            <span>The preview supports plain text in individual console.log calls.</span>
          ) : (
            <pre className="overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]">
              {result.output}
            </pre>
          )}
          <p className="text-xs text-muted-foreground">
            Local preview only. No script ran and no model was contacted.
          </p>
        </div>
      )}
    </Field>
  );
}
export default function CodeEditor({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-dvh w-full flex-col items-center justify-center gap-6 px-4 py-12 text-center"
    >
      <Badge variant="outline" size="xl" radius="full" className="h-7" asChild>
        <LaunchAction
          kind="docs"
          variant="outline"
          size="sm"
          className="gap-1.5 rounded-full shadow-none"
        >
          <span className="size-1.5 rounded-full bg-emerald-500" /> Agent Skills Ready{" "}
          <ArrowUpRight className="size-3" />
        </LaunchAction>
      </Badge>
      <h1 className="max-w-4xl text-4xl font-semibold text-balance sm:text-5xl md:text-6xl">
        Give AI agents the context{" "}
        <span className="text-muted-foreground lg:block">to build shadcn/ui.</span>
      </h1>
      <p className="max-w-2xl text-base text-balance text-muted-foreground">
        A curated shadcn registry with{" "}
        <strong className="font-medium text-foreground">polished components</strong>, blocks,
        templates, MCP tools, and Agent Skills for building modern interfaces with{" "}
        <strong className="font-medium text-foreground">developers and AI agents.</strong>
      </p>
      <Script />
      <Separator className="max-w-md" />
      <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
        <AvatarGroup aria-label="Example contributors">
          {reviewers.map((name) => (
            <Avatar key={name}>
              <AvatarImage src={demoAvatar(name)} alt={name} />
              <AvatarFallback>
                {name
                  .split(" ")
                  .map((word) => word[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
          ))}
        </AvatarGroup>
        <LaunchRating compact />
      </div>
    </section>
  );
}
