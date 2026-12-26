/** Adapted from the free ReUI c-input-group-18/19 and c-attachment-2
 * compositions in ai-chat-workspace-composer and ai-chat-comparison-composer.
 * MIT (c) 2025 Keenthemes Inc. Preserve REUI-LICENSE.txt.
 * These compact panels put model selection in the header, and need separate
 * document, image and local dictation actions in one bottom toolbar.
 */
import { useId, useRef } from "react";
import { ArrowUp, BookOpen, FileText, Globe, ImagePlus, Mic, Plus, Square, X } from "lucide-react";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { ComparisonTip } from "../data/ai-chat-comparison-actions";
import type { ChatDraft } from "../data/ai-chat-draft";
import { CHAT_CONTEXTS } from "../data/ai-chat-session";
import { type SheetChatKind } from "./sheet-chat-model";

export default function SheetChatComposer({
  draft,
  kind,
  busy,
  onSend,
  onStop,
}: {
  draft: ChatDraft;
  kind: SheetChatKind;
  busy: boolean;
  onSend: () => void;
  onStop: () => void;
}) {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const { bindTextarea } = draft;
  const assistant = kind === "assistant";
  const prompt = assistant ? "Prompt" : "Ask Bricklane prompt";
  const contextLabel = assistant ? "Add workspace context" : "Add Bricklane context";
  const contextAction = assistant ? "Use web context" : "Use docs context";
  const sendLabel = busy
    ? "Stop response"
    : assistant
      ? "Send prompt"
      : "Send Ask Bricklane prompt";
  const remaining = CHAT_CONTEXTS.filter((item) => !draft.contextIds.includes(item.id));
  function addSources(ids: string[]) {
    draft.setContextIds((current) => [...new Set([...current, ...ids])]);
  }

  return (
    <form
      aria-label="Message composer"
      className="min-w-0 shrink-0 px-4 pt-1 pb-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <Field className="min-w-0 gap-0">
        <FieldLabel htmlFor={id} className="sr-only">
          {prompt}
        </FieldLabel>
        <InputGroup className="min-w-0 rounded-xl bg-background shadow-none has-disabled:bg-background has-disabled:opacity-100 dark:has-disabled:bg-background">
          {draft.contextIds.length > 0 && (
            <InputGroupAddon align="block-start" className="min-w-0 px-2 pt-2">
              <AttachmentGroup role="group" aria-label="Attached context" className="w-full gap-2">
                {draft.contextIds.map((key) => {
                  const isImage = key.startsWith("image:");
                  const name = isImage
                    ? key.slice("image:".length)
                    : CHAT_CONTEXTS.find((item) => item.id === key)?.name;
                  return (
                    <Attachment key={key} size="xs" className="max-w-[min(15rem,100%)]">
                      <AttachmentMedia>{isImage ? <ImagePlus /> : <FileText />}</AttachmentMedia>
                      <AttachmentContent>
                        <AttachmentTitle title={name}>{name}</AttachmentTitle>
                      </AttachmentContent>
                      <AttachmentActions>
                        <AttachmentAction
                          type="button"
                          aria-label={`Remove ${name}`}
                          onClick={() =>
                            draft.setContextIds((current) => current.filter((id) => id !== key))
                          }
                        >
                          <X />
                        </AttachmentAction>
                      </AttachmentActions>
                    </Attachment>
                  );
                })}
              </AttachmentGroup>
            </InputGroupAddon>
          )}
          <InputGroupTextarea
            id={id}
            ref={bindTextarea}
            autoFocus
            value={draft.value}
            onChange={(event) => draft.setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                onSend();
              }
            }}
            rows={2}
            placeholder={assistant ? "How can I help you today?" : "Ask Bricklane…"}
            className="max-h-32 min-h-16 text-sm"
          />
          <InputGroupAddon align="block-end" className="gap-1 px-2 pb-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <InputGroupButton
                  size="icon-sm"
                  aria-label={contextLabel}
                  disabled={!remaining.length}
                  title={contextLabel}
                >
                  <Plus />
                </InputGroupButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="reui-reference">
                <DropdownMenuLabel>Local workspace files</DropdownMenuLabel>
                {remaining.map((source) => (
                  <DropdownMenuItem key={source.id} onSelect={() => addSources([source.id])}>
                    <FileText />
                    {source.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <ComparisonTip label="Add image · file name only">
              <InputGroupButton
                aria-label="Add image"
                size="icon-sm"
                onClick={() => picker.current?.click()}
              >
                <ImagePlus />
              </InputGroupButton>
            </ComparisonTip>
            <ComparisonTip label={assistant ? "Use sample web context" : "Use local documentation"}>
              <InputGroupButton
                size="icon-sm"
                aria-label={contextAction}
                aria-pressed={draft.webSearch}
                className="aria-pressed:bg-muted aria-pressed:text-foreground"
                onClick={() => draft.setWebSearch(!draft.webSearch)}
              >
                {assistant ? <Globe /> : <BookOpen />}
              </InputGroupButton>
            </ComparisonTip>
            <div className="ms-auto flex items-center gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <InputGroupButton
                    size="icon-sm"
                    aria-label="Use voice input"
                    title="Voice input demo"
                  >
                    <Mic />
                  </InputGroupButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="reui-reference">
                  <DropdownMenuLabel>Sample dictation · no recording</DropdownMenuLabel>
                  {["Show my overdue items", "Draft a QA checklist"].map((text) => (
                    <DropdownMenuItem
                      key={text}
                      onSelect={() =>
                        draft.prepare(
                          [draft.value, text].filter(Boolean).join(" "),
                          draft.contextIds,
                        )
                      }
                    >
                      <Mic />
                      {text}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <InputGroupButton
                type={busy ? "button" : "submit"}
                size="icon-sm"
                variant="default"
                aria-label={sendLabel}
                disabled={!busy && !draft.value.trim()}
                onClick={busy ? onStop : undefined}
              >
                {busy ? <Square /> : <ArrowUp />}
              </InputGroupButton>
            </div>
          </InputGroupAddon>
        </InputGroup>
        <p className="pt-1.5 text-center text-[11px] text-muted-foreground">
          {draft.contextIds.some((id) => id.startsWith("image:"))
            ? "Local demo · only image names are used"
            : draft.webSearch
              ? assistant
                ? "Sample web context · offline"
                : "Local docs context enabled"
              : "Local demo · messages stay on this device"}
        </p>
      </Field>
      <input
        ref={picker}
        type="file"
        multiple
        accept="image/*"
        aria-label="Choose images"
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          addSources(
            files
              .filter((file) => file.type.startsWith("image/"))
              .map((file) => "image:" + file.name),
          );
          event.currentTarget.value = "";
        }}
      />
    </form>
  );
}
