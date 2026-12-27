import { useState } from "react";
import { Blocks, PlugZap, Search } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { InputGroup, InputGroupInput, InputGroupAddon } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { StartButton } from "./callout-actions";
import { ToolMark } from "./invite-stack";
import {
  filterServices,
  toggleService,
  changesPending,
  type Integration,
} from "./invite-tool-model";

type Connections = { active: Integration[]; onSave: (names: Integration[]) => void };

function Connector({ active, onSave, browse }: Connections & { browse: boolean }) {
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState(active);
  const results = filterServices(query);
  return (
    <>
      <InputGroup>
        <InputGroupInput
          aria-label="Find integrations"
          placeholder="Search tools or tasks"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
      </InputGroup>
      <div className="max-h-[min(44dvh,22rem)] overflow-y-auto px-1">
        {results.map(({ name, use }) => (
          <Label
            key={name}
            className="flex cursor-pointer items-center gap-2 rounded-lg p-2 hover:bg-muted"
          >
            <IconTile className="size-8 shrink-0 border-transparent bg-neutral-950 p-1.5 dark:bg-neutral-950">
              <ToolMark name={name} />
            </IconTile>
            <span className="min-w-0 flex-1">
              {name}
              <span className="mt-1 block text-xs font-normal text-muted-foreground">{use}</span>
            </span>
            <Checkbox
              aria-label={name}
              checked={draft.includes(name)}
              onCheckedChange={() => setDraft((current) => toggleService(current, name))}
            />
          </Label>
        ))}
        {results.length === 0 && (
          <div className="py-3 text-center">
            <p role="status">No integrations found.</p>
            <Button variant="link" onClick={() => setQuery("")}>
              Clear search
            </Button>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {draft.length} selected · {results.length} shown
      </p>
      {browse && (
        <StartButton prompt="Your next chapter starts here" variant="ghost">
          Get Started
        </StartButton>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" type="button">
            Cancel
          </Button>
        </DialogClose>
        <DialogClose asChild>
          <Button
            type="button"
            disabled={!changesPending(active, draft)}
            onClick={() => onSave(draft)}
          >
            {!draft.length && active.length ? "Disconnect all" : "Save connections"}
          </Button>
        </DialogClose>
      </DialogFooter>
    </>
  );
}

export function ToolDialog({ active, onSave, browse = false }: Connections & { browse?: boolean }) {
  const text = browse ? "Browse Integrations" : "Connect MCP";
  const Icon = browse ? Blocks : PlugZap;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="lg"
          className={
            browse
              ? "bg-neutral-800 text-white hover:bg-neutral-700 focus-visible:ring-white/70"
              : "bg-blue-600 text-white hover:bg-blue-500 focus-visible:ring-white/70"
          }
        >
          <Icon aria-hidden="true" data-icon="inline-start" />
          {text}
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{text}</DialogTitle>
          <DialogDescription>
            {browse
              ? "Search by task or tool and select example integrations."
              : "Choose the tools available to your sample MCP client."}{" "}
            Changes stay in this preview. No services are contacted.
          </DialogDescription>
        </DialogHeader>
        <Connector active={active} onSave={onSave} browse={browse} />
      </DialogContent>
    </Dialog>
  );
}
