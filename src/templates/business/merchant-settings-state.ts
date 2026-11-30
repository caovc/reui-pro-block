import { useCallback, useMemo, useState, type SetStateAction } from "react";
import {
  createMerchantConnections,
  createMerchantMembers,
  readMerchantPreferences,
  type MerchantConnection,
  type MerchantMember,
} from "./merchant-settings-model";

type MerchantSettingsWorkspace = {
  workspaceId: string;
  members: MerchantMember[];
  connections: MerchantConnection[];
};
function createWorkspace(workspaceId: string): MerchantSettingsWorkspace {
  return {
    workspaceId,
    members: createMerchantMembers(),
    connections: createMerchantConnections(),
  };
}

/** The shell owns this hook so route unmounts do not discard workspace edits. */
export function useMerchantSettingsModel(workspaceId = "Bricklane") {
  const [preferences, setPreferences] = useState(readMerchantPreferences);
  const [workspaces, setWorkspaces] = useState<Record<string, MerchantSettingsWorkspace>>({});
  const initialWorkspace = useMemo(() => createWorkspace(workspaceId), [workspaceId]);
  const workspace = Object.hasOwn(workspaces, workspaceId)
    ? workspaces[workspaceId]
    : initialWorkspace;
  const setMembers = useCallback(
    (update: SetStateAction<MerchantMember[]>) => {
      setWorkspaces((current) => {
        const value = Object.hasOwn(current, workspaceId) ? current[workspaceId] : initialWorkspace;
        const members = typeof update === "function" ? update(value.members) : update;
        return { ...current, [workspaceId]: { ...value, members } };
      });
    },
    [workspaceId, initialWorkspace],
  );
  const setConnections = useCallback(
    (update: SetStateAction<MerchantConnection[]>) => {
      setWorkspaces((current) => {
        const value = Object.hasOwn(current, workspaceId) ? current[workspaceId] : initialWorkspace;
        const connections = typeof update === "function" ? update(value.connections) : update;
        return { ...current, [workspaceId]: { ...value, connections } };
      });
    },
    [workspaceId, initialWorkspace],
  );
  return { ...workspace, setMembers, setConnections, preferences, setPreferences };
}
export type MerchantSettingsModel = ReturnType<typeof useMerchantSettingsModel>;
