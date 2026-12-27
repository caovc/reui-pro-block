// Adapted from free ReUI c-tree-3 and c-checkbox-9, MIT (c) Keenthemes.
// Retain focus and expansion in the tree. Selection belongs to the invitation.
import { hotkeysCoreFeature, syncDataLoaderFeature } from "@headless-tree/core";
import { useTree } from "@headless-tree/react";
import { useState } from "react";
import { Tree, TreeItem, TreeItemLabel } from "@/components/reui/tree";
import { Badge } from "@/components/reui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { findRoles, type Role, type RoleGroup } from "./editor-roles-model";

type Node = Role & { children?: string[] };

function Choices({
  groups,
  expanded,
  change,
  roles,
  toggle,
  searching,
}: {
  groups: RoleGroup[];
  searching: boolean;
  expanded: string[];
  change: React.Dispatch<React.SetStateAction<string[]>>;
  roles: string[];
  toggle: (name: string) => void;
}) {
  const [matches, setMatches] = useState(() => groups.map((g) => g.name));
  const nodes: Record<string, Node> = {
    root: { name: "Roles", children: groups.map((group) => group.name) },
  };
  for (const group of groups) {
    nodes[group.name] = { name: group.name, children: group.roles.map((role) => role.name) };
    for (const role of group.roles) nodes[role.name] = role;
  }
  const tree = useTree<Node>({
    rootItemId: "root",
    initialState: { focusedItem: groups[0].name },
    state: { expandedItems: searching ? matches : expanded },
    setExpandedItems: searching ? setMatches : change,
    getItemName: (item) => item.getItemData().name,
    isItemFolder: (item) => !!item.getItemData().children,
    onPrimaryAction: (item) => {
      if (!item.isFolder()) toggle(item.getId());
    },
    dataLoader: { getItem: (id) => nodes[id], getChildren: (id) => nodes[id]?.children ?? [] },
    features: [syncDataLoaderFeature, hotkeysCoreFeature],
  });
  return (
    <Tree tree={tree} indent={14} aria-label="Permission roles" className="p-1.5">
      {tree.getItems().map((item) => {
        const { name, hint } = item.getItemData();
        const group = item.isFolder();
        const checked = roles.includes(name);
        return (
          <TreeItem key={name} item={item} asChild>
            <div
              aria-label={name}
              aria-checked={group ? undefined : checked}
              onFocus={(event) => {
                if (event.target === event.currentTarget) item.setFocused();
              }}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget || ![" ", "Enter"].includes(event.key))
                  return;
                event.preventDefault();
                if (!event.repeat) {
                  if (!group) toggle(name);
                  else if (item.isExpanded()) item.collapse();
                  else item.expand();
                }
              }}
            >
              <TreeItemLabel
                className={
                  group
                    ? "min-h-8 cursor-pointer font-medium"
                    : "min-h-8 cursor-pointer gap-2 not-in-data-[folder=true]:ps-6"
                }
              >
                {!group && (
                  <Checkbox
                    aria-label={name}
                    tabIndex={-1}
                    className="size-3.5 shrink-0"
                    checked={checked}
                    onClick={(event) => event.stopPropagation()}
                    onCheckedChange={() => toggle(name)}
                  />
                )}
                <span className="min-w-0 wrap-anywhere">{name}</span>
                {hint && (
                  <Badge
                    variant={
                      hint === "Privileged"
                        ? "destructive-light"
                        : hint === "MFA"
                          ? "warning-light"
                          : hint === "Export"
                            ? "focus-light"
                            : "outline"
                    }
                    className="ms-auto shrink-0"
                  >
                    {hint}
                  </Badge>
                )}
              </TreeItemLabel>
            </div>
          </TreeItem>
        );
      })}
    </Tree>
  );
}

export function PermissionTree({
  roles,
  query,
  toggle,
}: {
  roles: string[];
  query: string;
  toggle: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState(["Developer roles", "Finance roles"]);
  const term = query.trim().toLowerCase();
  const groups = findRoles(term);
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border">
      <div className="flex items-center justify-between gap-2 border-b bg-muted/25 px-3 py-1.5">
        <div>
          <p className="font-medium">Role groups</p>
          <p className="text-xs text-muted-foreground">
            {groups.length} {groups.length === 1 ? "group" : "groups"} available
          </p>
        </div>
        <Badge variant="outline" aria-live="polite" className="shrink-0">
          {roles.length} selected {roles.length === 1 ? "role" : "roles"}
        </Badge>
      </div>
      {groups.length ? (
        <Choices
          key={term}
          groups={groups}
          roles={roles}
          toggle={toggle}
          searching={!!term}
          expanded={expanded}
          change={setExpanded}
        />
      ) : (
        <Empty className="gap-1 p-6">
          <EmptyTitle>No roles found</EmptyTitle>
          <EmptyDescription>Try a group name or a risk hint.</EmptyDescription>
        </Empty>
      )}
    </div>
  );
}
