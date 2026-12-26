import { useState, useId, useRef } from "react";
import { type Value as PhoneValue } from "react-phone-number-input";
import { X, Plus, Info, CircleHelp, Upload } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { ColorPicker, ColorPickerSwatches } from "@/components/reui/color-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { demoAvatar } from "@/lib/demo-artwork";
import { DriveTimezone, DrivePhoneInput } from "@/templates/collaboration/drive-settings-free";
import { useFields, zones, owner } from "./account-admin-state";
import {
  Row,
  mutedClass,
  Section,
  TextRow,
  Choice,
  ChoiceRow,
  SwitchRow,
  Initials,
} from "./account-admin-fields";

const accents = [
  { label: "Slate", value: "#596174" },
  { label: "Orange", value: "#f97316" },
  { label: "Pink", value: "#ec4899" },
  { label: "Green", value: "#16a34a" },
  { label: "Blue", value: "#3b82f6" },
  { label: "Indigo", value: "#6366f1" },
];
function InviteDomains() {
  const { page, setList } = useFields();
  const domains = page.lists.domains ?? ["bricklane.example", "team.bln.example", "relay.test"];
  const [open, setOpen] = useState(false);
  const [domain, setDomain] = useState("");
  const [error, setError] = useState("");
  function add() {
    const value = domain.trim().toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(value)) {
      setError("Enter a domain such as team.example.");
      return;
    }
    if (domains.includes(value)) {
      setError("This domain is already on the list.");
      return;
    }
    setList("domains", [...domains, value]);
    setOpen(false);
  }
  return (
    <Row title="Invite Domains" description="Allow signups from trusted company domains." topLabel>
      <div className="flex flex-wrap items-center gap-2">
        {domains.map((domain) => (
          <Badge key={domain} variant="outline" className="max-w-full gap-1">
            <span className="truncate">{domain}</span>
            <button
              type="button"
              aria-label={"Remove " + domain}
              onClick={() =>
                setList(
                  "domains",
                  domains.filter((item) => item !== domain),
                )
              }
            >
              <X className="size-3" />
            </button>
          </Badge>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setOpen(true);
            setDomain("");
            setError("");
          }}
        >
          <Plus />
          Add domain
        </Button>
      </div>
      <p className={mutedClass}>Only trusted company domains are auto-approved for invites.</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add invite domain</DialogTitle>
            <DialogDescription>Allow invitations from this company domain.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="admin-add-domain">Invite domain</FieldLabel>
            <Input
              id="admin-add-domain"
              placeholder="team.example"
              value={domain}
              aria-invalid={!!error}
              onChange={(event) => {
                setDomain(event.target.value);
                setError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  add();
                }
              }}
            />
          </Field>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={add}>
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Row>
  );
}
export function General() {
  const { page, setText } = useFields();
  const languageId = useId();
  const timezoneId = useId();
  const [help, setHelp] = useState(false);
  const [domainHelp, setDomainHelp] = useState(false);
  return (
    <>
      <Section
        title="Workspace Basics"
        description="Keep your workspace identity and invite defaults tidy."
      >
        <TextRow
          title="Workspace Name"
          description="Used in shared pages and invites."
          initial="Bricklane Studio"
          required
          hint="Appears in invite flows and the workspace switcher."
        />
        <TextRow
          title="Workspace Domain"
          description="Keep the public URL short and clear."
          initial="bricklane-studio"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          prefix="work.test/"
          extra={
            <>
              <TooltipProvider>
                <Tooltip open={domainHelp} onOpenChange={setDomainHelp}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="About the workspace domain"
                      className="inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-ring"
                      onClick={(event) => {
                        event.preventDefault();
                        setDomainHelp(true);
                      }}
                    >
                      <Info className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    Choose the workspace address used in new invitations and shared links.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <Badge variant="success-light">Connected</Badge>
            </>
          }
          hint="New invite and share links will use this slug."
        />
        <InviteDomains />
        <Row title="Accent Color" description="Use one color for key status and links.">
          <ColorPicker
            value={page.text.accent ?? accents[3].value}
            onValueChange={(value) => value && setText("accent", value)}
          >
            <ColorPickerSwatches
              aria-label="Accent Color"
              shape="circle"
              colors={accents}
              className="flex flex-wrap justify-start gap-2 [--color-picker-swatch-size:1.5rem] [&_[aria-selected=true]]:ring-2 [&_[aria-selected=true]]:ring-foreground/65 [&_[aria-selected=true]]:ring-offset-2 [&_[aria-selected=true]]:ring-offset-background [&_[aria-selected=true]_svg]:sr-only"
            />
          </ColorPicker>
        </Row>
      </Section>
      <Section
        title="Regional Preferences"
        description="Choose how dates, language, and time are displayed."
      >
        <Row
          title="Language And Timezone"
          description="Keep the workspace readable for the whole team."
          topLabel
        >
          <div className="space-y-2">
            <label htmlFor={languageId} className="font-medium">
              Language
            </label>
            <Choice
              id={languageId}
              title="Language"
              value={page.text.Language ?? "English"}
              change={(value) => setText("Language", value)}
              options={["English", "Deutsch", "Français", "Español"]}
            />
            <p className={mutedClass}>Sets shared UI copy for this workspace.</p>
            <label htmlFor={timezoneId} className="block font-medium">
              Timezone
            </label>
            <DriveTimezone
              id={timezoneId}
              value={page.text.Timezone ?? zones[0]}
              onChange={(value) => setText("Timezone", value)}
            />
            <p className={mutedClass}>Used in summaries, reviews, and scheduled digests.</p>
          </div>
        </Row>
        <ChoiceRow
          title="Week Start"
          description="Match your planning cadence."
          options={["Monday", "Sunday", "Saturday"]}
        />
        <ChoiceRow
          title="Date Format"
          description="Keep reports and summaries consistent."
          options={["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"]}
          hint="Applies to exports, reports, and activity tables."
        />
      </Section>
      <Section
        title="Editor Behavior"
        description="Tighten small workflow defaults for daily operations."
        action={
          <Button
            type="button"
            variant="ghost"
            className="px-0 text-sm"
            onClick={() => setHelp(true)}
          >
            <CircleHelp />
            Help Center
          </Button>
        }
      >
        <SwitchRow title="Send On Enter" description="Post updates without opening a composer." />
        <SwitchRow
          title="Markdown Shortcuts"
          description="Expand formatting while you type."
          initial
        />
        <SwitchRow title="Compact Tables" description="Fit more rows in planning views." initial />
      </Section>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editor Behavior</DialogTitle>
            <DialogDescription>
              Send On Enter governs when an update is posted. Markdown Shortcuts expand formatting
              in your editor. Compact Tables reduces spacing between rows.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => setHelp(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function Profile() {
  const { page, setText } = useFields();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const photo = page.text.Photo ?? demoAvatar(owner.name);
  const email = page.text["Email Address"] ?? owner.email;
  return (
    <>
      <Section
        title="Personal Details"
        description="Keep your identity and recovery details current."
      >
        <Row title="Profile Photo" description="Shown in approvals, mentions, and member lists.">
          <div className="flex flex-wrap items-center gap-2">
            <Initials name={page.text["Full Name"] ?? owner.name} photo={photo} />
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-label="Choose profile photo"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (!file) return;
                if (
                  file.size > 512000 ||
                  !["image/png", "image/jpeg", "image/webp"].includes(file.type)
                ) {
                  setError("Choose a PNG, JPG, or WebP image under 500 KB.");
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === "string" && fileInput.current?.files?.[0] === file) {
                    setText("Photo", reader.result);
                    setError("");
                  }
                };
                reader.onerror = () => setError("This image could not be read.");
                reader.readAsDataURL(file);
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (fileInput.current) {
                  fileInput.current.value = "";
                  fileInput.current.click();
                }
              }}
            >
              <Upload />
              Change
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!photo}
              onClick={() => {
                if (fileInput.current) fileInput.current.value = "";
                setText("Photo", "");
                setError("");
              }}
            >
              <X />
              Remove
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
        </Row>
        <TextRow
          title="Full Name"
          description="Used on assignments and reviews."
          initial={owner.name}
          required
          pattern=".*\S.*"
        />
        <TextRow
          title="Email Address"
          description="Primary sign-in and alert email."
          type="email"
          required
          initial={owner.email}
          extra={
            email === owner.email ? <Badge variant="success-light">Verified</Badge> : undefined
          }
        />
        <Row title="Phone Number" description="Used for urgent account recovery.">
          <DrivePhoneInput
            aria-label="Phone Number"
            defaultCountry="US"
            value={(page.text.Phone ?? "+14155550118") as PhoneValue}
            onChange={(value) => setText("Phone", value || "")}
            popupClassName="reui-reference"
          />
          <p className={mutedClass}>Used only for security verification and recovery alerts.</p>
        </Row>
        <TextRow
          title="Username"
          description="Used in mentions and shared links."
          initial="maraellis"
          prefix="@"
          required
          hint="Used in mentions, profile links, and shared comments."
        />
      </Section>
      <Section
        title="Profile Details"
        description="Control how your profile appears across the workspace."
      >
        <ChoiceRow
          title="Role"
          description="Public title shown on shared workspace surfaces."
          options={["Ops lead", "Product lead", "Designer", "Engineer"]}
        />
        <ChoiceRow
          title="Timezone"
          description="Used in profile hovers and review schedules."
          options={zones}
        />
        <TextRow
          title="Website"
          description="Link to your public profile or workspace page."
          initial="mara.bricklane.example"
          prefix="https://"
          hint="Link to a public profile, team page, or portfolio."
        />
        <TextRow
          title="Bio"
          description="Short profile context for teammates and reviewers."
          initial="I coordinate workspace access and keep the Bricklane operations team connected."
          multiline
        />
      </Section>
      <Section
        title="Display Preferences"
        description="Choose where your profile and updates appear first."
      >
        <ChoiceRow
          title="Landing View"
          description="Open into the most useful workspace view."
          options={["Inbox", "Workspace", "Approvals"]}
        />
        <ChoiceRow
          title="Profile Visibility"
          description="Control who can browse your details."
          options={["Workspace", "Team only", "Private"]}
        />
        <SwitchRow
          title="Show Local Time"
          description="Display your timezone on profile hovers."
          initial
        />
      </Section>
    </>
  );
}
