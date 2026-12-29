/** ReUI c-attachment-2 and c-dropdown-menu-7 on the shared Input Group composer.
 * MIT, Keenthemes. See ../../components/reui/REUI-LICENSE.txt.
 */
import { Activity, BookOpen, Plus, Rocket, TriangleAlert } from "lucide-react";
import { Attachment, AttachmentContent, AttachmentTitle } from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Composer } from "./assistant-composer";
import type { AssistantController } from "./assistant-controller";
import { pageSources } from "./assistant-popup-model";

const icons = new Map([
  ["page", Activity],
  ["incident", TriangleAlert],
  ["book", BookOpen],
  ["release", Rocket],
]);

function ContextMenu({ chat }: { chat: AssistantController }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          type="button"
          aria-label="Attach context"
          title="Attach context"
        >
          <Plus />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        aria-label="Attach context"
        className="reui-reference w-[min(15rem,calc(100vw-1.5rem))]"
      >
        <DropdownMenuGroup aria-label="Read With This Question">
          <DropdownMenuLabel>Read With This Question</DropdownMenuLabel>
          {pageSources.map(({ id, label, detail }) => {
            const Icon = icons.get(id) ?? Activity;
            return (
              <DropdownMenuCheckboxItem
                key={id}
                checked={chat.draft.contextIds.includes(id)}
                onCheckedChange={() => chat.toggle(id)}
                onSelect={(event) => event.preventDefault()}
              >
                <Icon />
                <span>
                  {label}
                  <span className="block text-xs text-muted-foreground">{detail}</span>
                </span>
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PromptContext({ read }: { read: string[] }) {
  const selected = pageSources.filter((source) => read.includes(source.id));
  if (!selected.length) return null;
  return (
    <div
      aria-label="Question context"
      role="group"
      className="ms-auto flex w-fit max-w-full flex-wrap justify-end gap-1"
    >
      {selected.map(({ id, label }) => {
        const Icon = icons.get(id) ?? Activity;
        return (
          <Attachment key={id} size="xs" className="flex-nowrap gap-1.5 text-xs">
            <Icon className="size-3.5 text-muted-foreground" />
            <AttachmentContent>
              <AttachmentTitle>{label}</AttachmentTitle>
            </AttachmentContent>
          </Attachment>
        );
      })}
    </div>
  );
}

export function PopupComposer({ chat }: { chat: AssistantController }) {
  return (
    <Field className="shrink-0 gap-1 px-4 pb-3 [&_textarea]:min-h-14">
      <Composer
        chat={chat}
        label="Ask a question"
        placeholder="Ask about this page"
        sendLabel="Send question"
        controls={<ContextMenu chat={chat} />}
        footer={
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Replies can be wrong. Check before acting.
          </p>
        }
      />
    </Field>
  );
}
