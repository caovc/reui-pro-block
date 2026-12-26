// ReUI c-tabs-7 line tabs with native radio-menu alternatives on phones.
// WorkspaceTrail is the actual free c-breadcrumb-4 adapter used by Navbar 1.
import { Copy, Ellipsis, Folder, Menu, Plus, Search, Share2, Star } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { WorkspaceTrail } from "./navbar-variants/first-run/free/trail";
import { Participants } from "./history-shared";
import { DashboardDialog } from "./dash-shared";
import DashboardLink from "./dash-shared-link";
import { coworkers } from "./dash-worklog-model";

function BoardMenu() {
  const ref = useRef<HTMLButtonElement>(null);
  const opening = useRef(false);
  const [share, setShare] = useState<HTMLElement | null>(null);
  const [digest, setDigest] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Preview link copied");
    } catch {
      setShare(ref.current);
    }
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="More actions" ref={ref}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            if (opening.current) event.preventDefault();
            opening.current = false;
          }}
        >
          <DropdownMenuItem
            onSelect={() => {
              opening.current = true;
              setShare(ref.current);
            }}
          >
            <Share2 />
            Share
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void copy()}>
            <Copy />
            Copy link
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={digest}
            onCheckedChange={(checked) => {
              setDigest(!!checked);
              toast.success(
                checked
                  ? "Weekly digest enabled for this preview. No email will be sent."
                  : "Weekly digest disabled.",
              );
            }}
          >
            Weekly digest
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {share && (
        <DashboardLink name="delivery board" anchor={share} onClose={() => setShare(null)} />
      )}
    </>
  );
}

function BriefDialog({
  anchor,
  onClose,
  onCreate,
}: {
  anchor: HTMLElement;
  onClose: () => void;
  onCreate: (name: string, body: string) => void;
}) {
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  return (
    <DashboardDialog
      title="New Brief"
      description="Save a local project brief in Files."
      returnTo={anchor}
      onClose={onClose}
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && body.trim()) {
            onCreate(name.trim(), body.trim());
            onClose();
          }
        }}
      >
        <Field>
          <FieldLabel htmlFor="brief-title">Brief title</FieldLabel>
          <Input
            id="brief-title"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="brief-content">Summary</FieldLabel>
          <Textarea
            id="brief-content"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={1200}
            required
          />
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!name.trim() || !body.trim()}>
            Save brief
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

const sections = ["Overview", "Worklog", "Files", "Reports"];

export default function WorklogHeader({
  tab,
  onTab,
  onSearch,
  onCreate,
}: {
  tab: string;
  onTab: (tab: string) => void;
  onSearch: () => void;
  onCreate: (name: string, body: string) => void;
}) {
  const [starred, setStarred] = useState(false);
  const [brief, setBrief] = useState<HTMLElement | null>(null);
  return (
    <header className="grid min-w-0 grid-cols-1 gap-1.5 border-b pb-3">
      <h1 className="text-base font-semibold sm:text-lg">Delivery Board</h1>
      <div className="flex min-w-0 items-center justify-between gap-1">
        <div className="min-w-0 [&_ol]:flex-nowrap [&_ol]:gap-1 [&_li:last-child]:min-w-0 [&_li:last-child_span]:truncate sm:[&_ol]:gap-2">
          <WorkspaceTrail
            items={[
              ...["Accounts", "Delivery"].map((label, index) => ({
                label,
                content: (
                  <button
                    type="button"
                    className="flex items-center gap-1 hover:text-foreground"
                    aria-label={label}
                    onClick={() => onTab(index === 0 ? "Overview" : "Worklog")}
                  >
                    <Folder className="size-3.5" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                ),
              })),
              { label: "Northstar Rollout" },
            ]}
          />
        </div>
        <div className="flex shrink-0 items-center">
          <Button size="icon-sm" variant="ghost" aria-label="Search worklogs" onClick={onSearch}>
            <Search />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Star board"
            aria-pressed={starred}
            onClick={() => setStarred(!starred)}
          >
            <Star className={starred ? "fill-warning text-warning" : ""} />
          </Button>
          <BoardMenu />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <TabsList variant="line" aria-label="Board sections" className="hidden p-0 sm:flex">
          {sections.map((section) => (
            <TabsTrigger key={section} value={section}>
              {section}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="sm:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Open menu">
                <Menu />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup value={tab} onValueChange={onTab}>
                {sections.map((section) => (
                  <DropdownMenuRadioItem key={section} value={section}>
                    {section}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="icon-xs"
            className="rounded-full"
            aria-label="New Brief"
            onClick={(event) => setBrief(event.currentTarget)}
          >
            <Plus />
          </Button>
          <Separator orientation="vertical" className="max-h-5" />
          <Participants names={coworkers.map((person) => person.name)} visible={3} />
        </div>
      </div>
      {brief && <BriefDialog anchor={brief} onClose={() => setBrief(null)} onCreate={onCreate} />}
    </header>
  );
}
