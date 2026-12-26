import { useState } from "react";
import { Database, Warehouse, FileText, LayoutGrid, Search } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { STRATA_SOURCE_PROVIDERS } from "@/templates/workflow/strata-source-providers";
import { strataSourceHealth } from "@/templates/workflow/strata-sources-model";
import { type Connection } from "./technical-data-model";
import { CopyValue } from "./technical-inspector";

const categories = {
  Databases: Database,
  Warehouses: Warehouse,
  Files: FileText,
  Apps: LayoutGrid,
};
const healthBadge = {
  Healthy: "success-light",
  Paused: "secondary",
  Failing: "destructive-light",
  Degraded: "warning-light",
} as const;

export function ProviderIcon({ source }: { source: Connection }) {
  const Icon = categories[source.category];
  return (
    <IconTile variant="soft" className="text-info">
      <Icon />
    </IconTile>
  );
}

export function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full min-w-0">
        <SelectValue className="min-w-0 truncate" />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput
        aria-label={label}
        placeholder={label + "…"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  );
}

export function CopyAction({ label, value }: { label: string; value: string }) {
  const [manual, setManual] = useState("");
  return (
    <>
      <CopyValue label={label} value={value} onCopyError={() => setManual(value)} />
      <Dialog
        open={!!manual}
        onOpenChange={(open) => {
          if (!open) setManual("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy manually</DialogTitle>
            <DialogDescription>
              Clipboard access is unavailable. Select and copy this text.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label={label}
            readOnly
            value={manual}
            onFocus={(event) => event.target.select()}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SourceHeader({ source }: { source: Connection }) {
  const provider = STRATA_SOURCE_PROVIDERS.find((item) => item.name === source.provider);
  const linked = source.datasets.filter((dataset) => dataset.state !== "unlinked").length;
  const status = strataSourceHealth(source);
  return (
    <header className="space-y-3">
      <div className="flex items-center gap-3">
        <ProviderIcon source={source} />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 text-base font-semibold wrap-anywhere">{source.name}</h3>
            <Badge variant={healthBadge[status]}>{status}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>
              {source.provider} {provider?.technology}
            </span>
            <Badge variant="outline" size="sm">
              {source.environment}
            </Badge>
            <span>
              {linked} of {source.datasets.length} datasets linked
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
