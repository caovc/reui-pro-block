/** Free ReUI c-input-group-18/19 and c-attachment-2. Keenthemes, MIT.
 * See ../../components/reui/REUI-LICENSE.txt.
 */
import { useId, useLayoutEffect, useRef } from "react";
import { ArrowUp, Calendar, Mic, Square, X } from "lucide-react";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { ComparisonTip } from "./ai-chat-comparison-actions";
import { meetingById } from "./voice-calendar";
import type { VoiceController } from "./voice-controller";
import { ComposerTools } from "./voice-tools";
import { VoiceRecording } from "./voice-transport";

export function MeetingChips({
  chat,
  ids,
  editable = false,
}: {
  chat: VoiceController;
  ids: string[];
  editable?: boolean;
}) {
  if (!ids.length) return null;
  return (
    <AttachmentGroup
      role="group"
      aria-label={editable ? "Attached meetings" : "Meeting context"}
      className="max-w-full gap-1.5"
    >
      {ids.map((id) => {
        const meeting = meetingById(id, chat.state.schedule);
        if (!meeting) return null;
        return (
          <Attachment key={id} size="xs" className="max-w-[min(13rem,100%)]">
            <AttachmentMedia>
              <Calendar />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{meeting.title}</AttachmentTitle>
            </AttachmentContent>
            {editable && (
              <AttachmentActions>
                <AttachmentAction
                  type="button"
                  aria-label={"Remove " + meeting.title}
                  onClick={() => chat.toggleMeeting(id)}
                >
                  <X />
                </AttachmentAction>
              </AttachmentActions>
            )}
          </Attachment>
        );
      })}
    </AttachmentGroup>
  );
}

export function VoiceComposer({ chat }: { chat: VoiceController }) {
  const id = useId();
  const { draft, busy, recording } = chat;
  const editor = useRef<HTMLTextAreaElement>(null);
  const wasRecording = useRef(false);
  useLayoutEffect(() => {
    if (wasRecording.current && recording === null) {
      editor.current?.focus({ preventScroll: true });
    }
    wasRecording.current = recording !== null;
  }, [recording]);
  const typed = draft.value.trim().length > 0;
  return (
    <form
      className="flex min-w-0 flex-col gap-2 px-2 pb-2"
      onSubmit={(event) => {
        event.preventDefault();
        chat.submit();
      }}
    >
      <Field className="min-w-0 gap-1">
        <FieldLabel htmlFor={id} className="sr-only">
          Message the assistant
        </FieldLabel>
        <MeetingChips chat={chat} ids={draft.contextIds} editable={recording === null} />
        {recording !== null ? (
          <VoiceRecording started={recording} chat={chat} />
        ) : (
          <InputGroup className="min-h-10 items-end bg-background">
            <InputGroupTextarea
              ref={(node) => {
                editor.current = node;
                draft.bindTextarea(node);
              }}
              id={id}
              placeholder="Ask me anything"
              value={draft.value}
              rows={1}
              onChange={(event) => draft.setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing)
                  return;
                event.preventDefault();
                chat.submit();
              }}
              className="max-h-32 min-h-[38px] min-w-0 overflow-y-auto py-2 text-base leading-5 md:text-sm"
            />
            <InputGroupAddon align="inline-end" className="pb-1.5 pe-1.5">
              {busy ? (
                <InputGroupButton
                  size="icon-xs"
                  variant="default"
                  aria-label="Stop"
                  onClick={chat.session.stop}
                  className="size-6.5 rounded-full"
                >
                  <Square className="size-2.5 fill-current" />
                </InputGroupButton>
              ) : typed ? (
                <InputGroupButton
                  type="submit"
                  size="icon-xs"
                  variant="default"
                  aria-label="Send message"
                  className="size-6.5 rounded-full"
                >
                  <ArrowUp />
                </InputGroupButton>
              ) : (
                <ComparisonTip label="Simulated recording. No microphone is used.">
                  <InputGroupButton
                    aria-label="Record a voice note"
                    size="icon-xs"
                    className="size-6.5 rounded-full"
                    onClick={chat.start}
                  >
                    <Mic />
                  </InputGroupButton>
                </ComparisonTip>
              )}
            </InputGroupAddon>
          </InputGroup>
        )}
      </Field>
      <ComposerTools chat={chat} />
    </form>
  );
}
