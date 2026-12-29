import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { assistantModule, type AssistantModule } from "./assistants-entries";
import VoiceAssistant from "./voice-assistant";
import BranchingChat from "./branching-chat";
import AssistantStructured from "./assistant-structured";
import AssistantReceipts from "./assistant-receipts";
import AssistantDocs from "./assistant-docs";
import AssistantPopup from "./assistant-popup";

const views: Record<AssistantModule, ComponentType<BlockProps>> = {
  "voice-assistant": VoiceAssistant,
  "branching-chat": BranchingChat,
  "assistant-structured": AssistantStructured,
  "assistant-receipts": AssistantReceipts,
  "assistant-docs": AssistantDocs,
  "assistant-popup": AssistantPopup,
};

export function ChatBlock({ block }: BlockProps) {
  const module = assistantModule(block);
  if (!module) throw new Error("Unknown chat block " + block.id);
  const View = views[module];
  return (
    <div data-assistant={block.id} className="reui-reference min-w-0">
      <View key={block.id} block={block} />
    </div>
  );
}
