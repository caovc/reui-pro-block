import { createContext, useContext, useId, useRef, useState, type ReactNode } from "react";
import type { Value as PhoneValue } from "react-phone-number-input";
import {
  Bell,
  CalendarDays,
  ChartColumn,
  CircleHelp,
  CreditCard,
  Ellipsis,
  Filter,
  Info,
  Mail,
  MessageSquare,
  Monitor,
  Network,
  Plus,
  Puzzle,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  User,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react";
import {
  DomainRecordGrid,
  domainTextMatches,
  type DomainField,
} from "@/blocks/data/grid-advanced-model-grid";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge, type BadgeProps } from "@/components/reui/badge";
import { ColorPicker, ColorPickerSwatches } from "@/components/reui/color-picker";
import { IconTile } from "@/components/reui/icon-tile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { demoAvatar } from "@/lib/demo-artwork";
import {
  DriveApprovers,
  DrivePhoneInput,
  DriveTimezone,
} from "@/templates/collaboration/drive-settings-free";
import "../reference.css";

const sections = [
  { name: "General", icon: Settings },
  { name: "Profile", icon: User },
  { name: "Members", icon: Users },
  { name: "Permissions", icon: Shield },
  { name: "Notifications", icon: Bell },
  { name: "Integrations", icon: Puzzle },
] as const;
type SectionName = (typeof sections)[number]["name"];
type Role = "Owner" | "Admin" | "Editor" | "Viewer";
type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  job: string;
  team: string;
  status: string;
  activity: string;
};

const initialMembers: Member[] = [
  {
    id: "mara",
    name: "Mara Ellis",
    email: "mara@bricklane.example",
    role: "Owner",
    job: "Operations director",
    team: "Operations",
    status: "Active",
    activity: "Active now",
  },
  {
    id: "ivy",
    name: "Ivy Chen",
    email: "ivy@bricklane.example",
    role: "Editor",
    job: "Revenue manager",
    team: "Revenue",
    status: "Invited",
    activity: "Invited 2 days ago",
  },
  {
    id: "owen",
    name: "Owen Reed",
    email: "owen@bricklane.example",
    role: "Admin",
    job: "Platform lead",
    team: "Engineering",
    status: "Active",
    activity: "12 min ago",
  },
  {
    id: "rosa",
    name: "Rosa Bell",
    email: "rosa@bricklane.example",
    role: "Editor",
    job: "Support manager",
    team: "Support",
    status: "Needs review",
    activity: "Today",
  },
  {
    id: "theo",
    name: "Theo West",
    email: "theo@bricklane.example",
    role: "Viewer",
    job: "Design lead",
    team: "Design",
    status: "Active",
    activity: "Yesterday",
  },
];
const [owner] = initialMembers;
const controls = ["Owner", "Admin", "Editor"] as const;
const zones = [
  "(GMT+1) Berlin",
  "(GMT) London",
  "(GMT-5) New York",
  "(GMT+8) Singapore",
  "(GMT+9) Tokyo",
];
const storageKey = "bricklane:account-admin:v1";
type PageValues = {
  text: Record<string, string>;
  checks: Record<string, boolean>;
  lists: Record<string, string[]>;
  roster?: Member[];
};
type Workspace = Record<SectionName, PageValues>;
const emptyPage = (): PageValues => ({ text: {}, checks: {}, lists: {} });

function isMap(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function isPage(value: unknown): value is PageValues {
  return (
    isMap(value) &&
    isMap(value.text) &&
    Object.values(value.text).every((item) => typeof item === "string") &&
    isMap(value.checks) &&
    Object.values(value.checks).every((item) => typeof item === "boolean") &&
    isMap(value.lists) &&
    Object.values(value.lists).every(
      (items) => Array.isArray(items) && items.every((item) => typeof item === "string"),
    ) &&
    (value.roster === undefined ||
      (Array.isArray(value.roster) &&
        value.roster.every(
          (member) =>
            isMap(member) &&
            Object.keys(owner).every((key) => typeof member[key] === "string") &&
            ["Owner", "Admin", "Editor", "Viewer"].includes(String(member.role)),
        )))
  );
}
function readWorkspace(): Workspace {
  const workspace: Workspace = {
    General: emptyPage(),
    Profile: emptyPage(),
    Members: emptyPage(),
    Permissions: emptyPage(),
    Notifications: emptyPage(),
    Integrations: emptyPage(),
  };
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (isMap(stored))
      for (const { name } of sections) {
        const page = stored[name];
        if (isPage(page)) workspace[name] = page;
      }
  } catch {
    /* A preview with storage disabled still keeps its settings while open. */
  }
  return workspace;
}

type EditPage = (update: (page: PageValues) => PageValues) => void;
const PageContext = createContext<{ page: PageValues; update: EditPage } | null>(null);
function useFields() {
  const { page, update } = useContext(PageContext)!;
  return {
    page,
    update,
    setText: (key: string, value: string) =>
      update((state) => ({ ...state, text: { ...state.text, [key]: value } })),
    setCheck: (key: string, value: boolean) =>
      update((state) => ({ ...state, checks: { ...state.checks, [key]: value } })),
    setList: (key: string, value: string[]) =>
      update((state) => ({ ...state, lists: { ...state.lists, [key]: value } })),
  };
}
const cardClass = "min-w-0 gap-0 divide-y rounded-2xl py-0 shadow-none ring-1 ring-foreground/10";
const mutedClass = "text-sm leading-relaxed text-muted-foreground";
function Section({
  title,
  description,
  action,
  children,
  enclosed = true,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  enclosed?: boolean;
}) {
  return (
    <section className="min-w-0">
      <header className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 self-stretch">
          <h2 className="text-lg font-semibold leading-7 tracking-tight">{title}</h2>
          <p className={"mt-px " + mutedClass}>{description}</p>
        </div>
        {action}
      </header>
      {enclosed ? <Card className={cardClass}>{children}</Card> : children}
    </section>
  );
}
function Row({
  title,
  description,
  controlId,
  topLabel,
  extra,
  icon,
  children,
}: {
  title: string;
  description: string;
  controlId?: string;
  topLabel?: boolean;
  extra?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:items-center sm:gap-6">
      <div className={topLabel ? "space-y-0.5 sm:self-start" : "space-y-0.5"}>
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {icon}
          {controlId ? <label htmlFor={controlId}>{title}</label> : title}
          {extra}
        </div>
        <p id={controlId ? controlId + "-description" : undefined} className={mutedClass}>
          {description}
        </p>
      </div>
      <div className="min-w-0 space-y-2 has-[>[data-slot=switch]]:flex has-[>[data-slot=switch]]:items-center">
        {children}
      </div>
    </div>
  );
}
function TextRow({
  title,
  description,
  initial = "",
  hint,
  prefix,
  extra,
  multiline,
  required,
  type = "text",
  pattern,
}: {
  title: string;
  description: string;
  initial?: string;
  hint?: string;
  prefix?: string;
  extra?: ReactNode;
  multiline?: boolean;
  required?: boolean;
  type?: string;
  pattern?: string;
}) {
  const { page, setText } = useFields();
  const id = useId();
  const props = {
    id,
    "aria-label": title,
    "aria-describedby": id + "-description",
    value: page.text[title] ?? initial,
    required,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setText(title, e.target.value),
  };
  return (
    <Row title={title} description={description} controlId={id} extra={extra}>
      {multiline ? (
        <Textarea {...props} rows={4} />
      ) : prefix ? (
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>{prefix}</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput {...props} pattern={pattern} type={type} />
        </InputGroup>
      ) : (
        <Input {...props} type={type} pattern={pattern} />
      )}
      {hint && <p className={mutedClass}>{hint}</p>}
    </Row>
  );
}
function Choice({
  title,
  id,
  options,
  value,
  change,
}: {
  title: string;
  id?: string;
  options: readonly string[];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={change}>
      <SelectTrigger id={id} className="w-full" aria-label={title}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
function ChoiceRow({
  title,
  description,
  options,
  icon,
  extra,
  hint,
}: {
  title: string;
  description: string;
  options: readonly string[];
  icon?: ReactNode;
  extra?: ReactNode;
  hint?: string;
}) {
  const { page, setText } = useFields();
  const id = useId();
  return (
    <Row title={title} description={description} controlId={id} icon={icon} extra={extra}>
      <Choice
        id={id}
        title={title}
        options={options}
        value={page.text[title] ?? options[0]}
        change={(value) => setText(title, value)}
      />
      {hint && <p className={mutedClass}>{hint}</p>}
    </Row>
  );
}
function SwitchRow({
  title,
  description,
  initial = false,
  icon,
  extra,
}: {
  title: string;
  description: string;
  initial?: boolean;
  icon?: ReactNode;
  extra?: ReactNode;
}) {
  const { page, setCheck } = useFields();
  const id = useId();
  return (
    <Row title={title} description={description} controlId={id} icon={icon} extra={extra}>
      <Switch
        id={id}
        aria-label={title}
        aria-describedby={id + "-description"}
        checked={page.checks[title] ?? initial}
        onCheckedChange={(value) => setCheck(title, value)}
      />
    </Row>
  );
}
function ChecksRow({
  title,
  description,
  options,
}: {
  title: string;
  description: string;
  options: readonly string[];
}) {
  const { page, setCheck } = useFields();
  return (
    <Row title={title} description={description}>
      {options.map((option, i) => (
        <label key={option} className="flex items-center gap-2 text-sm">
          <Checkbox
            aria-label={option}
            checked={page.checks[option] ?? i < 2}
            onCheckedChange={(value) => setCheck(option, value === true)}
          />
          {option}
        </label>
      ))}
    </Row>
  );
}
function ActionMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={"Actions for " + label}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}
function Initials({ name, photo }: { name: string; photo?: string }) {
  return (
    <Avatar>
      <AvatarImage src={photo || undefined} alt="" />
      <AvatarFallback aria-hidden="true">
        {name
          .split(/\s+/)
          .slice(0, 2)
          .map((word) => word[0])
          .join("")}
      </AvatarFallback>
    </Avatar>
  );
}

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
function General() {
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
function Profile() {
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

const accessAreas = [
  { name: "Approvals", caption: "Review flows", icon: ShieldCheck },
  { name: "Reports", caption: "Shared insights", icon: ChartColumn },
  { name: "Billing", caption: "Plans and invoices", icon: CreditCard },
  { name: "Apps", caption: "Connected tools", icon: Puzzle },
];
function Members({ profile }: { profile: PageValues }) {
  const { page, update, setCheck } = useFields();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 5 });
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const members = (page.roster ?? initialMembers).map((member) =>
    member.id === owner.id
      ? {
          ...member,
          name: profile.text["Full Name"] ?? owner.name,
          email: profile.text["Email Address"] ?? owner.email,
        }
      : member,
  );
  const visible = members.filter(
    (member) =>
      (status === "All statuses" || member.status === status) && domainTextMatches(member, search),
  );
  function changeRoster(change: (roster: Member[]) => Member[]) {
    update((state) => ({ ...state, roster: change(state.roster ?? initialMembers) }));
    setPagination((state) => ({ ...state, pageIndex: 0 }));
  }
  function invite() {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a name and a valid email address.");
      return;
    }
    if (members.some((member) => member.email.toLowerCase() === cleanEmail)) {
      setError("This email is already on the member list.");
      return;
    }
    const member: Member = {
      name: cleanName,
      email: cleanEmail,
      id: "invite:" + cleanEmail,
      role: (page.text["Default Role"] ?? "Editor") as Role,
      job: "Workspace member",
      team: "Workspace",
      status: "Invited",
      activity: "Invited just now",
    };
    changeRoster((items) => [member, ...items]);
    setInviting(false);
    setSearch("");
    setStatus("All statuses");
  }
  const fields: DomainField<Member>[] = [
    {
      id: "member",
      title: "Member",
      size: 295,
      value: (member) => member.name,
      render: (member) => (
        <div className="flex items-center gap-3">
          <Initials name={member.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium">{member.name}</span>
              <Badge
                variant={
                  member.role === "Admin"
                    ? "info-light"
                    : member.role === "Viewer"
                      ? "warning-light"
                      : member.role === "Owner"
                        ? "secondary"
                        : "outline"
                }
              >
                {member.role}
              </Badge>
            </div>
            <p className="truncate text-muted-foreground">{member.email}</p>
          </div>
        </div>
      ),
    },
    {
      id: "job",
      title: "Role",
      size: 188,
      value: (member) => member.job,
      render: (member) => (
        <>
          <span className="block truncate">{member.job}</span>
          <span className="block truncate text-muted-foreground">{member.team}</span>
        </>
      ),
    },
    {
      id: "activity",
      title: "Activity",
      size: 154,
      value: (member) => member.status,
      render: (member) => (
        <>
          <Badge
            variant={
              member.status === "Active"
                ? "success-light"
                : member.status === "Invited"
                  ? "info-light"
                  : "warning-light"
            }
          >
            {member.status}
          </Badge>
          <p className="truncate text-muted-foreground">{member.activity}</p>
        </>
      ),
    },
    {
      id: "actions",
      title: "Actions",
      header: () => <span className="sr-only">Actions</span>,
      size: 50,
      value: (member) => member.id,
      render: (member) => (
        <ActionMenu label={member.name}>
          {member.role === "Owner" ? (
            <DropdownMenuItem disabled>Workspace owner</DropdownMenuItem>
          ) : (
            <>
              {(["Admin", "Editor", "Viewer"] as const)
                .filter((role) => role !== member.role)
                .map((role) => (
                  <DropdownMenuItem
                    key={role}
                    onSelect={() =>
                      changeRoster((items) =>
                        items.map((item) => (item.id === member.id ? { ...item, role } : item)),
                      )
                    }
                  >
                    Make {role.toLowerCase()}
                  </DropdownMenuItem>
                ))}
              {member.status === "Needs review" && (
                <DropdownMenuItem
                  onSelect={() =>
                    changeRoster((items) =>
                      items.map((item) =>
                        item.id === member.id
                          ? { ...item, status: "Active", activity: "Reviewed just now" }
                          : item,
                      ),
                    )
                  }
                >
                  Approve access
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(member)}>
                Remove member
              </DropdownMenuItem>
            </>
          )}
        </ActionMenu>
      ),
    },
  ];
  return (
    <>
      <Section title="Invite Defaults" description="Keep new member access clear and predictable.">
        <ChoiceRow
          title="Default Role"
          description="Use one safe default for new members."
          options={["Editor", "Viewer", "Admin"]}
        />
        <ChoiceRow
          title="Team Visibility"
          description="Control how much member detail is exposed."
          options={["Limited roster", "Full roster", "Team only"]}
        />
        <div className="space-y-6 px-5 py-4">
          <div>
            <p className="font-medium">Workspace Access</p>
            <p className={mutedClass}>Choose the default areas new members can use.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {accessAreas.map(({ name, caption, icon: Icon }, i) => {
              const selected = page.checks[name] ?? i < 2;
              return (
                <label
                  key={name}
                  className={
                    "relative flex min-w-0 cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 " +
                    (selected ? "border-foreground/30 bg-muted" : "bg-card")
                  }
                >
                  <Checkbox
                    aria-label={name}
                    checked={selected}
                    className="absolute right-2 top-2"
                    onCheckedChange={(value) => setCheck(name, value === true)}
                  />
                  <IconTile className="mb-1">
                    <Icon />
                  </IconTile>
                  <span className="font-medium">{name}</span>
                  <span className="text-xs text-muted-foreground">{caption}</span>
                </label>
              );
            })}
          </div>
        </div>
      </Section>
      <Section
        title="Workspace Members"
        description="Search, review, and update workspace access."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setInviting(true);
              setEmail("");
              setName("");
              setError("");
            }}
          >
            <UserPlus />
            Invite member
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-2 px-5 py-4">
          <InputGroup className="w-full sm:max-w-96">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search members"
              placeholder="Search members…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPagination({ ...pagination, pageIndex: 0 });
              }}
            />
          </InputGroup>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline">
                <Filter />
                {status === "All statuses" ? "Status" : status}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {["All statuses", "Active", "Invited", "Needs review"].map((item) => (
                <DropdownMenuItem
                  key={item}
                  onSelect={() => {
                    setStatus(item);
                    setPagination({ ...pagination, pageIndex: 0 });
                  }}
                >
                  {item}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="ml-auto text-muted-foreground">
            {visible.length} {visible.length === 1 ? "member" : "members"}
          </span>
        </div>
        <DomainRecordGrid
          data={visible}
          fields={fields}
          getRowId={(member) => member.id}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationControls={{ sizes: [5, 10, 25] }}
          scrollArea="horizontal"
          className="min-w-0 [&_table]:min-w-[600px]"
        />
      </Section>
      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>
              Add a member to the workspace with the {page.text["Default Role"] ?? "Editor"} role.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="admin-invite-name">Member name</FieldLabel>
            <Input
              id="admin-invite-name"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="admin-invite-email">Email address</FieldLabel>
            <Input
              type="email"
              id="admin-invite-email"
              autoComplete="off"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  invite();
                }
              }}
            />
          </Field>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setInviting(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={invite}>
              Invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {removing?.name}?</DialogTitle>
            <DialogDescription>
              This member will leave the roster when you update these settings.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                changeRoster((items) => items.filter((member) => member.id !== removing?.id));
                setRemoving(null);
              }}
            >
              Remove member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const permissionGroups = [
  {
    title: "Workspace access",
    description: "Core admin actions for setup, members, and connected tools.",
    rows: [
      { title: "Edit workspace settings", defaults: [true, true, false] },
      { title: "Invite and remove members", defaults: [true, true, false] },
      { title: "Manage integrations", defaults: [true, true, false] },
    ],
  },
  {
    title: "Approval controls",
    description: "Review coverage for routing, billing, and security changes.",
    rows: [
      { title: "Approve routing changes", defaults: [true, true, true] },
      { title: "Review billing changes", defaults: [true, false, false] },
      { title: "Review security alerts", defaults: [true, true, false] },
    ],
  },
];
function Permissions({ members }: { members: Member[] }) {
  const { page, setCheck, setList } = useFields();
  return (
    <>
      {!page.checks.dismissed && (
        <Alert variant="warning" className="-mb-4">
          <ShieldCheck />
          <AlertTitle>Access review is enabled.</AlertTitle>
          <AlertDescription>
            High-risk admin changes now require review from an active owner.
          </AlertDescription>
          <AlertAction>
            <Button type="button" size="sm" onClick={() => setCheck("dismissed", true)}>
              Dismiss
            </Button>
          </AlertAction>
        </Alert>
      )}
      <Section
        title="Role Permissions"
        description="Review which capabilities are enabled for each access level."
        enclosed={false}
      >
        <div className="space-y-4">
          {permissionGroups.map((group) => (
            <Card
              key={group.title}
              className="min-w-0 gap-4 rounded-2xl border px-4 py-4 shadow-none ring-0 sm:px-5"
            >
              <div className="space-y-0.5">
                <h3 className="font-medium">{group.title}</h3>
                <p className={mutedClass}>{group.description}</p>
              </div>
              <Table aria-label={group.title} className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col" className="w-[44%] pl-0 text-foreground">
                      Capability
                    </TableHead>
                    {controls.map((role) => (
                      <TableHead key={role} scope="col" className="px-0 text-center text-xs">
                        {role}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.rows.map(({ title, defaults }) => (
                    <TableRow key={title}>
                      <TableHead
                        scope="row"
                        className="h-12 whitespace-normal pl-0 text-left font-normal text-foreground"
                      >
                        {title}
                      </TableHead>
                      {controls.map((role, i) => {
                        const key = role + " can " + title.toLowerCase();
                        return (
                          <TableCell key={role} className="px-0 text-center">
                            <Checkbox
                              aria-label={key}
                              checked={page.checks[key] ?? defaults[i]}
                              onCheckedChange={(value) => setCheck(key, value === true)}
                            />
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ))}
        </div>
      </Section>
      <Section
        title="Security Controls"
        description="Reduce risk on shared devices and long-running admin sessions."
      >
        <SwitchRow
          title="Require 2FA"
          description="Force a second factor for admins and reviewers."
          initial
        />
        <ChoiceRow
          title="Session Timeout"
          description="Sign out long-running admin sessions."
          options={["8 hours", "4 hours", "1 hour", "30 minutes"]}
        />
        <SwitchRow
          title="Trusted Device Review"
          description="Review new browsers before saving trust."
          initial
        />
      </Section>
      <Section
        title="Approval Routing"
        description="Keep the right reviewers attached to sensitive changes."
      >
        <Row
          title="Approval Reviewers"
          description="Default reviewers for workflow and access changes."
        >
          <DriveApprovers
            inputLabel="Approval Reviewers"
            value={page.lists.reviewers ?? [owner.id, "owen", "rosa"]}
            onChange={(value) => setList("reviewers", value)}
            members={members.map((member) => ({
              ...member,
              role: member.job,
              department: member.team,
              access: member.role === "Owner" || member.role === "Admin" ? member.role : "Member",
              status:
                member.status === "Active"
                  ? "Active"
                  : member.status === "Invited"
                    ? "Invited"
                    : "Limited",
            }))}
          />
        </Row>
        <ChoiceRow
          title="Review Digest"
          description="Choose how pending approvals are bundled."
          options={["Hourly", "Daily", "Instant"]}
        />
        <SwitchRow
          title="Dual Approval"
          description="Require two approvers for critical changes."
          initial
        />
      </Section>
    </>
  );
}
function Notifications() {
  return (
    <>
      <Section
        title="Digest Rules"
        description="Control when review updates and summaries are delivered."
      >
        <ChoiceRow
          title="Digest Cadence"
          description="Batch routine updates into one summary."
          options={["Morning brief", "Evening brief", "Weekly digest"]}
        />
        <ChoiceRow
          title="Quiet Hours"
          description="Pause low-priority alerts after hours."
          options={["After hours", "Overnight", "Off"]}
        />
        <SwitchRow
          title="Quiet Weekends"
          description="Mute routine updates from Friday evening."
          initial
        />
        <ChecksRow
          title="Digest Content"
          description="Choose what gets bundled into routine digests."
          options={["Approval Activity", "Member Access Changes", "Integration Sync Health"]}
        />
      </Section>
      <Section title="Channels" description="Choose which surfaces stay active during the workday.">
        <ChoiceRow
          title="Email"
          description="Route approval and access reviews to inbox."
          options={["Important only", "All updates", "Off"]}
          icon={
            <IconTile>
              <Mail />
            </IconTile>
          }
          extra={<Badge variant="success-light">Recommended</Badge>}
        />
        <SwitchRow
          title="Desktop"
          description="Keep active admin alerts on desktop."
          icon={
            <IconTile>
              <Monitor />
            </IconTile>
          }
          extra={<Badge variant="info-light">Live</Badge>}
          initial
        />
        <SwitchRow
          title="Mobile"
          description="Send urgent actions to your phone."
          icon={
            <IconTile>
              <Smartphone />
            </IconTile>
          }
        />
        <SwitchRow
          title="Slack"
          description="Post mentions and escalations to team channels."
          icon={
            <IconTile>
              <MessageSquare />
            </IconTile>
          }
          initial
        />
      </Section>
      <Section
        title="Review Alerts"
        description="Keep the most important admin events hard to miss."
      >
        <SwitchRow
          title="Access Reviews"
          description="Alert owners when member access changes."
          initial
        />
        <SwitchRow
          title="Integration Failures"
          description="Raise an alert when sync jobs stop."
          initial
        />
        <ChoiceRow
          title="Approval Reminders"
          description="Decide how often pending approvals are nudged."
          options={["Instant", "Hourly", "Daily"]}
        />
        <ChecksRow
          title="Instant Alerts"
          description="Choose which events should bypass the digest."
          options={["Permission Escalations", "Guest Invite Exceptions", "Failed Automations"]}
        />
      </Section>
    </>
  );
}

const tools = [
  {
    name: "Slack",
    description: "Share approvals and review mentions.",
    detail: "Connected to #ops-reviews",
    status: "Connected",
    icon: MessageSquare,
  },
  {
    name: "Google Meet",
    description: "Use shared huddle links for reviews.",
    detail: "Assigned to client calls",
    status: "Default",
    icon: Video,
  },
  {
    name: "Zoom",
    description: "Keep a backup host for escalations.",
    detail: "Ready for leadership reviews",
    status: "Available",
    icon: Video,
  },
  {
    name: "Loom",
    description: "Record async handoff updates.",
    detail: "Used by support and product",
    status: "Connected",
    icon: Monitor,
  },
  {
    name: "OpenAI",
    description: "Draft summaries and routing notes.",
    detail: "Used in triage automation",
    status: "Connected",
    icon: Sparkles,
  },
  {
    name: "n8n",
    description: "Run webhook and approval flows.",
    detail: "Syncs review automations",
    status: "Live",
    icon: Network,
  },
  {
    name: "Google Calendar",
    description: "Reserve review time across teams.",
    detail: "Linked to shared workspace calendars",
    status: "Needs setup",
    icon: CalendarDays,
  },
];
type ConnectedTool = (typeof tools)[number];
function initialConnection(tool: ConnectedTool) {
  return ["Connected", "Default", "Live"].includes(tool.status);
}
const serviceBadge: Record<string, BadgeProps["variant"]> = {
  Connected: "success-light",
  Default: "info-light",
  Live: "info-light",
  Available: "outline",
  Disconnected: "secondary",
  "Needs setup": "warning-light",
};
function Integrations() {
  const { page, update, setText } = useFields();
  const [directory, setDirectory] = useState(false);
  const [managing, setManaging] = useState<ConnectedTool | null>(null);
  const [note, setNote] = useState("");
  const connected = (tool: ConnectedTool) => page.checks[tool.name] ?? initialConnection(tool);
  const meetings = tools
    .filter((tool) => ["Google Meet", "Zoom"].includes(tool.name) && connected(tool))
    .map((tool) => tool.name);
  const preferred = page.text["Default Meeting Tool"] ?? "Google Meet";
  const meeting = meetings.includes(preferred) ? preferred : (meetings[0] ?? "None connected");
  function connect(tool: ConnectedTool, value: boolean) {
    update((state) => {
      const checks = { ...state.checks, [tool.name]: value };
      const fallback = meetings.find((name) => name !== tool.name) ?? "";
      const text =
        !value && meeting === tool.name
          ? { ...state.text, "Default Meeting Tool": fallback }
          : state.text;
      return { ...state, checks, text };
    });
  }
  function manage(tool: ConnectedTool) {
    setDirectory(false);
    setManaging(tool);
    setNote(page.text[tool.name] ?? tool.detail);
  }
  function toolRow(tool: ConnectedTool) {
    const active = connected(tool);
    const status = active
      ? tool.name === meeting
        ? "Default"
        : tool.status === "Live"
          ? "Live"
          : "Connected"
      : page.checks[tool.name] === undefined
        ? tool.status
        : "Disconnected";
    const Icon = tool.icon;
    return (
      <div
        role="group"
        aria-label={tool.name}
        key={tool.name}
        className="flex flex-col items-start gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <IconTile>
            <Icon />
          </IconTile>
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{tool.name}</p>
            <p className={mutedClass}>{tool.description}</p>
            <p className={"break-words " + mutedClass}>{page.text[tool.name] ?? tool.detail}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={serviceBadge[status]}>{status}</Badge>
          <Button
            type="button"
            size="sm"
            variant={active ? "outline" : "default"}
            onClick={() => (active ? manage(tool) : connect(tool, true))}
          >
            {active ? "Manage" : "Connect"}
          </Button>
          <ActionMenu label={tool.name}>
            {active && (
              <DropdownMenuItem onSelect={() => manage(tool)}>Manage connection</DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => connect(tool, !active)}>
              {active ? "Disconnect" : "Connect"}
            </DropdownMenuItem>
          </ActionMenu>
        </div>
      </div>
    );
  }
  return (
    <>
      <Section
        title="Connected Tools"
        description="Keep meetings, messaging, and async handoffs in sync."
        action={
          <Button type="button" size="sm" variant="outline" onClick={() => setDirectory(true)}>
            Browse directory
          </Button>
        }
      >
        {tools.slice(0, 4).map(toolRow)}
      </Section>
      <Section
        title="Automation Tools"
        description="Link AI and workflow services to daily operating flows."
      >
        {tools.slice(4).map(toolRow)}
      </Section>
      <Section
        title="Sync Defaults"
        description="Choose where shared meetings and routine updates land."
      >
        <Row title="Default Meeting Tool" description="Use one provider for review links.">
          <Choice
            title="Default Meeting Tool"
            options={meetings.length ? meetings : ["None connected"]}
            value={meeting}
            change={(value) => setText("Default Meeting Tool", value)}
          />
        </Row>
        <SwitchRow
          title="Calendar Sync"
          description="Keep review events in shared calendars."
          initial
        />
        <SwitchRow
          title="Daily Recap Post"
          description="Send end-of-day updates into the ops channel."
        />
      </Section>
      <Dialog open={directory} onOpenChange={setDirectory}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Integration directory</DialogTitle>
            <DialogDescription>Choose a workspace tool to connect or manage.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[55vh] divide-y overflow-auto">
            {tools.map((tool) => (
              <div key={tool.name} className="flex items-center justify-between gap-3 py-2">
                <span>{tool.name}</span>
                <Button
                  type="button"
                  aria-label={(connected(tool) ? "Manage " : "Connect ") + tool.name}
                  size="sm"
                  variant="outline"
                  onClick={() => (connected(tool) ? manage(tool) : connect(tool, true))}
                >
                  {connected(tool) ? "Manage" : "Connect"}
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setDirectory(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!managing}
        onOpenChange={(open) => {
          if (!open) setManaging(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage {managing?.name}</DialogTitle>
            <DialogDescription>
              Set the connection note displayed in the workspace.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="admin-integration-note">Connection note</FieldLabel>
            <Input
              id="admin-integration-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setManaging(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (managing) setText(managing.name, note.trim());
                setManaging(null);
              }}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AccountAdmin() {
  const [saved, setSaved] = useState(readWorkspace);
  const [draft, setDraft] = useState(saved);
  const [active, setActive] = useState<SectionName>("General");
  const [feedback, setFeedback] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const page = draft[active];
  function edit(update: (page: PageValues) => PageValues) {
    setDraft((state) => ({ ...state, [active]: update(state[active]) }));
    setFeedback("");
  }
  function save() {
    if (!form.current?.reportValidity()) return;
    const next = { ...saved, [active]: page };
    setSaved(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
      setFeedback(
        active === "Notifications"
          ? "Notification preferences saved."
          : active + " settings saved.",
      );
    } catch {
      setFeedback("Settings saved for this preview. Browser storage is unavailable.");
    }
  }
  const roster = (saved.Members.roster ?? initialMembers).map((member) =>
    member.id === owner.id
      ? {
          ...member,
          name: saved.Profile.text["Full Name"] ?? owner.name,
          email: saved.Profile.text["Email Address"] ?? owner.email,
        }
      : member,
  );
  const panels: Record<SectionName, ReactNode> = {
    General: <General />,
    Profile: <Profile />,
    Members: <Members profile={saved.Profile} />,
    Permissions: <Permissions members={roster} />,
    Notifications: <Notifications />,
    Integrations: <Integrations />,
  };
  return (
    <section
      aria-label="Account admin"
      className="reui-reference mx-auto w-full max-w-[928px] px-4 py-4 text-sm text-foreground sm:py-12"
    >
      <header className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold leading-8 tracking-tight">Admin Settings</h1>
          <p className={"mt-px " + mutedClass}>
            Manage your profile, workspace defaults, access, and connected tools.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDraft((state) => ({ ...state, [active]: saved[active] }));
              setFeedback(active + " changes canceled.");
            }}
          >
            Cancel
          </Button>
          <Button type="button" onClick={save}>
            Update
          </Button>
        </div>
      </header>
      <div
        role="status"
        aria-live="polite"
        className={feedback ? "mb-3 text-sm text-muted-foreground" : "sr-only"}
      >
        {feedback}
      </div>
      <Tabs
        value={active}
        onValueChange={(value) => {
          if (sections.some(({ name }) => name === value)) {
            setActive(value as SectionName);
            setFeedback("");
          }
        }}
        className="min-w-0 gap-10"
      >
        <ScrollArea
          role="region"
          aria-label="Admin settings navigation"
          type="auto"
          className="-mb-2 min-w-0 max-w-full"
        >
          <div className="w-max pb-2">
            <TabsList
              variant="line"
              aria-label="Admin settings sections"
              className="h-[54px] w-max gap-6 px-[3px] py-2"
            >
              {sections.map(({ name, icon: Icon }) => (
                <TabsTrigger key={name} value={name} className="h-[38px] gap-2 px-0">
                  <Icon aria-hidden="true" />
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        {sections.map(({ name }) => (
          <TabsContent key={name} value={name} className="min-w-0">
            {active === name && (
              <PageContext.Provider value={{ page, update: edit }}>
                <form
                  ref={form}
                  onSubmit={(event) => event.preventDefault()}
                  className="grid min-w-0 gap-10"
                >
                  {panels[name]}
                </form>
              </PageContext.Provider>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
