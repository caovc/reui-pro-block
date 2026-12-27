import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { editorsModule, type EditorModule } from "./editors-entries";
import EditorProfile from "./editor-profile";
import EditorCheckout from "./editor-checkout";
import EditorInvoice from "./editor-invoice";
import EditorAuth from "./editor-auth";
import EditorMember from "./editor-member";
import EditorVerification from "./editor-verification";
import EditorTicket from "./editor-ticket";
import EditorKeys from "./editor-keys";
import EditorRoles from "./editor-roles";
import EditorCustomer from "./editor-customer";
import EditorDeployment from "./editor-deployment";
import EditorProduct from "./editor-product";

const views = {
  "editor-profile": EditorProfile,
  "editor-checkout": EditorCheckout,
  "editor-invoice": EditorInvoice,
  "editor-auth": EditorAuth,
  "editor-member": EditorMember,
  "editor-verification": EditorVerification,
  "editor-ticket": EditorTicket,
  "editor-keys": EditorKeys,
  "editor-roles": EditorRoles,
  "editor-customer": EditorCustomer,
  "editor-deployment": EditorDeployment,
  "editor-product": EditorProduct,
} satisfies Record<EditorModule, ComponentType<BlockProps>>;

export default function EditorBlock({ block }: BlockProps) {
  const name = editorsModule(block);
  if (!name) throw new Error("Unknown editor block " + block.id);
  const View = views[name];
  return <View key={block.id} block={block} />;
}
