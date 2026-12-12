import { useId, useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import "../reference.css";

const initialCapabilities = [
  {
    name: "Workspace Settings",
    description: "Review team defaults, project preferences and workspace details.",
    enabled: true,
  },
  {
    name: "Billing Management",
    description: "Review subscription terms, account invoices and plan changes.",
    enabled: false,
  },
  {
    name: "Integration Setup",
    description: "Connect external apps and maintain the workspace credentials.",
    enabled: true,
  },
  {
    name: "Permissions Control",
    description: "Review access scopes and grant permissions to collaborators.",
    enabled: false,
  },
  {
    name: "Map Creation",
    description: "Create workspace maps and organize the locations they contain.",
    enabled: false,
  },
  {
    name: "Data Export",
    description: "Download workspace data for reports, analysis and reviews.",
    enabled: true,
  },
  {
    name: "User Roles",
    description: "Assign team roles and update each person's responsibilities.",
    enabled: true,
  },
  {
    name: "Security Settings",
    description: "Manage the security policies and controls that protect the workspace.",
    enabled: true,
  },
  {
    name: "Insights Access",
    description: "See usage trends, reporting dashboards and project performance.",
    enabled: false,
  },
  {
    name: "Merchant List",
    description: "Organize merchant records and link them with workspace accounts.",
    enabled: false,
  },
];

export default function AccountCapabilities() {
  const id = useId();
  const [capabilities, setCapabilities] = useState(initialCapabilities);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const opener = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  return (
    <div className="reui-reference p-4 md:p-12">
      <Frame role="region" aria-labelledby={`${id}-title`} className="mx-auto w-full max-w-[800px]">
        <FrameHeader className="items-start gap-3 min-[360px]:flex-row min-[360px]:items-center min-[360px]:justify-between min-[360px]:gap-4">
          <div className="min-w-0 space-y-0.5">
            <FrameTitle role="heading" aria-level={2} id={`${id}-title`} className="leading-snug">
              Role Permissions for Project Manager
            </FrameTitle>
            <FrameDescription className="leading-5">
              Manage the workspace capabilities available to this role.
            </FrameDescription>
          </div>
          <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
              if (nextOpen) {
                setName("");
                setDescription("");
                setError("");
              }
              setOpen(nextOpen);
            }}
          >
            <DialogTrigger asChild>
              <Button type="button" ref={opener} aria-label="New permission">
                Permission{" "}
                <Badge variant="success" size="xs">
                  New
                </Badge>
              </Button>
            </DialogTrigger>
            <DialogContent
              className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto"
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                nameInput.current?.focus();
              }}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                opener.current?.focus();
              }}
            >
              <DialogHeader>
                <DialogTitle>New permission</DialogTitle>
                <DialogDescription>Add a capability to the Project Manager role.</DialogDescription>
              </DialogHeader>
              <form
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const title = name.trim();
                  if (!title) return;
                  if (
                    capabilities.some(
                      (capability) => capability.name.toLowerCase() === title.toLowerCase(),
                    )
                  ) {
                    setError("A permission with this name already exists.");
                    nameInput.current?.focus();
                    return;
                  }
                  setCapabilities((current) => [
                    ...current,
                    { name: title, description: description.trim(), enabled: false },
                  ]);
                  setOpen(false);
                }}
              >
                <FieldGroup>
                  <Field data-invalid={Boolean(error)}>
                    <FieldLabel htmlFor={`${id}-new-name`}>Permission name</FieldLabel>
                    <Input
                      id={`${id}-new-name`}
                      ref={nameInput}
                      required
                      value={name}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? `${id}-error` : undefined}
                      onChange={(event) => {
                        setName(event.target.value);
                        setError("");
                      }}
                    />
                    {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${id}-new-description`}>Description</FieldLabel>
                    <Textarea
                      id={`${id}-new-description`}
                      rows={2}
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                    />
                  </Field>
                </FieldGroup>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={!name.trim()}>
                    Add permission
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </FrameHeader>
        <FramePanel>
          <ItemGroup
            aria-label="Project Manager capabilities"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {capabilities.map((capability, index) => {
              const fieldId = `${id}-capability-${index}`;
              return (
                <Item
                  key={capability.name}
                  role="listitem"
                  variant="outline"
                  className="min-w-0 flex-nowrap"
                >
                  <ItemContent className="min-w-0 gap-1.5">
                    <ItemTitle id={`${fieldId}-name`} className="line-clamp-none wrap-anywhere">
                      {capability.name}
                    </ItemTitle>
                    {capability.description && (
                      <ItemDescription
                        id={`${fieldId}-description`}
                        className="wrap-anywhere max-[360px]:line-clamp-none"
                      >
                        {capability.description}
                      </ItemDescription>
                    )}
                  </ItemContent>
                  <ItemActions>
                    <Switch
                      aria-labelledby={`${fieldId}-name`}
                      aria-describedby={
                        capability.description ? `${fieldId}-description` : undefined
                      }
                      checked={capability.enabled}
                      onCheckedChange={(checked) =>
                        setCapabilities((current) =>
                          current.map((item) =>
                            item.name === capability.name ? { ...item, enabled: checked } : item,
                          ),
                        )
                      }
                    />
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
        </FramePanel>
      </Frame>
    </div>
  );
}
