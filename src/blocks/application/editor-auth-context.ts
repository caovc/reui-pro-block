import { createContext, useContext } from "react";
import type { Policy } from "./editor-auth-model";
interface PolicyControls {
  policy: Policy;
  update: <K extends keyof Policy>(key: K, value: Policy[K]) => void;
  patch: (changes: Partial<Policy>) => void;
}
export const PolicyContext = createContext<PolicyControls | undefined>(undefined);
export function usePolicy() {
  const context = useContext(PolicyContext);
  if (!context) throw new Error("Missing policy provider");
  return context;
}
