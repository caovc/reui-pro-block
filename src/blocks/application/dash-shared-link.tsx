import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CopyValue } from "./technical-inspector";
import { DashboardDialog } from "./dash-shared";

export default function DashboardLink({
  name,
  anchor,
  onClose,
}: {
  name: string;
  anchor: HTMLElement;
  onClose: () => void;
}) {
  const href = window.location.href;
  return (
    <DashboardDialog
      title={"Share " + name}
      description="This link opens the original preview. Local changes are private to this session."
      onClose={onClose}
      returnTo={anchor}
    >
      <div className="min-w-0 space-y-2">
        <Label htmlFor="dashboard-link">Preview link</Label>
        <div className="flex items-center gap-2">
          <Input
            id="dashboard-link"
            value={href}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
          <CopyValue label="Copy preview link" value={href} />
        </div>
      </div>
      <DialogFooter>
        <Button onClick={onClose}>Done</Button>
      </DialogFooter>
    </DashboardDialog>
  );
}
