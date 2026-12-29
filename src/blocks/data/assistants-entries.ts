import type { BlockMeta } from "@/data/types";

const assistants = {
  "ai-chat-8": "voice-assistant",
  "ai-chat-9": "branching-chat",
  "ai-chat-10": "assistant-structured",
  "ai-chat-11": "assistant-receipts",
  "ai-chat-12": "assistant-docs",
  "ai-chat-13": "assistant-popup",
} as const;

export type AssistantModule = (typeof assistants)[keyof typeof assistants];

export function assistantModule(block: Pick<BlockMeta, "id">): AssistantModule | undefined {
  if (Object.hasOwn(assistants, block.id)) return assistants[block.id as keyof typeof assistants];
}
