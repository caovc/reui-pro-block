/** Adapted from free ReUI c-dropdown-menu-14, c-toggle-group-1 and c-skeleton-1.
 * MIT, Keenthemes. See ../../components/reui/REUI-LICENSE.txt.
 */
import { useEffect, useState } from "react";
import {
  CreditCard,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Plus,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Marker, MarkerContent } from "@/components/ui/marker";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const workspaces = [
  ["Bricklane Labs", "Enterprise", "from-violet-600 to-fuchsia-400"],
  ["Bricklane Research", "Pro", "from-sky-500 to-teal-500"],
  ["Grove Ops", "Team", "from-amber-600 to-lime-500"],
];
const themes = [
  { name: "Light", Icon: Sun },
  { name: "Dark", Icon: Moon },
  { name: "System", Icon: Monitor },
];

function useChatTheme() {
  const [theme, setTheme] = useState("");
  // Keep the current preview preset until the user chooses an override. Undo
  // the override on unmount so opening another example won't inherit it.
  useEffect(() => {
    if (!theme) return;
    const root = document.documentElement;
    const initial = root.classList.contains("dark");
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () =>
      root.classList.toggle("dark", theme === "Dark" || (theme === "System" && media.matches));
    update();
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
      root.classList.toggle("dark", initial);
    };
  }, [theme]);
  return { selected: theme || "System", setTheme };
}

function ChatTheme({ selected, setTheme }: ReturnType<typeof useChatTheme>) {
  function cycle(step: number) {
    const index = themes.findIndex(({ name }) => name === selected);
    setTheme(themes[(index + step + themes.length) % themes.length].name);
  }
  return (
    <DropdownMenuItem
      textValue="Theme"
      onSelect={(event) => {
        event.preventDefault();
        cycle(1);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          cycle(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <Palette />
      Theme
      <ToggleGroup
        type="single"
        aria-label="Theme"
        value={selected}
        onValueChange={(value) => {
          if (value) setTheme(value);
        }}
        size="sm"
        spacing={0}
        className="ms-auto rounded-lg bg-muted p-0.5"
        onClick={(event) => event.stopPropagation()}
      >
        {themes.map(({ name, Icon }) => (
          <ToggleGroupItem
            key={name}
            value={name}
            aria-label={name}
            title={name}
            className="h-6 min-w-6 rounded-md! px-1 data-[state=on]:bg-background data-[state=on]:shadow-xs aria-pressed:bg-background aria-pressed:shadow-xs"
          >
            <Icon />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </DropdownMenuItem>
  );
}

function Initials() {
  return (
    <Avatar className="size-6">
      <AvatarFallback className="text-[10px] font-medium">MC</AvatarFallback>
    </Avatar>
  );
}

function UserMenu({
  organization,
  onChoose,
}: {
  organization: string;
  onChoose: (name: string) => void;
}) {
  const theme = useChatTheme();
  const [extras, setExtras] = useState<string[]>([]);
  const options = [
    ...workspaces,
    ...extras.map((name) => [name, "Demo", "from-teal-500 to-blue-400"]),
  ];
  const plan = options.find(([name]) => name === organization)?.[1];
  const profile = () =>
    toast("Maya Chen", { description: "maya@bricklane.example · " + organization });
  const signOut = () =>
    toast("Demo account", { description: "This local preview has no active account session." });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label="Open user menu">
          <Initials />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        aria-label="Open user menu"
        className="reui-reference w-[min(16rem,calc(100vw-1.5rem))]"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-2 py-2 text-sm">
            <Initials />
            <span>
              Maya Chen
              <span className="block text-xs font-normal text-muted-foreground">
                maya@bricklane.example
              </span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup aria-label="Organizations">
          <DropdownMenuLabel>Organizations</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={organization} onValueChange={onChoose}>
            {options.map(([name, billing, gradient]) => (
              <DropdownMenuRadioItem key={name} value={name}>
                <span
                  aria-hidden="true"
                  className={cn("size-5 rounded-full bg-linear-to-br", gradient)}
                />
                <span>
                  {name}
                  <span className="block text-xs text-muted-foreground">{billing}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuItem
            onSelect={() => {
              const name = "Demo Studio " + (extras.length + 1);
              setExtras([...extras, name]);
              onChoose(name);
              toast("Local organization created", {
                description: name + " will reset when you reload.",
              });
            }}
          >
            <Plus />
            New Organization
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup aria-label="Account">
          <DropdownMenuLabel>Account</DropdownMenuLabel>
          <DropdownMenuItem onSelect={profile}>
            <User />
            Profile<Kbd className="ms-auto bg-transparent text-xs">⇧⌘P</Kbd>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              toast(organization, { description: plan + " plan. This demo has no payment method." })
            }
          >
            <CreditCard />
            Billing
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              toast("Preferences", {
                description: "Use the theme controls in this menu to change the preview.",
              })
            }
          >
            <Settings />
            Preferences
          </DropdownMenuItem>
          <ChatTheme {...theme} />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <LogOut />
          Sign Out<Kbd className="ms-auto bg-transparent text-xs">⇧⌘Q</Kbd>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const rowWidths = [
  [160, 64, 48],
  [224, 80, 40],
  [128, 64, 56],
  [192, 48, 48],
  [176, 80, 40],
  [144, 64, 56],
  [208, 80, 48],
  [112, 48, 40],
  [192, 48, 56],
  [224, 80, 48],
];

export function HealthPage() {
  const [organization, setOrganization] = useState(workspaces[0][0]);
  return (
    <>
      <header className="flex h-14 items-center gap-3 border-b px-4 sm:px-6">
        <Marker className="min-w-0 flex-1">
          <MarkerContent className="truncate font-medium text-foreground">
            {organization}
          </MarkerContent>
          <span aria-hidden className="size-1 shrink-0 rounded-full bg-muted-foreground/40" />
          <MarkerContent className="shrink-0">API Health</MarkerContent>
        </Marker>
        <UserMenu organization={organization} onChoose={setOrganization} />
      </header>
      <div aria-hidden="true" className="space-y-8 p-4 sm:p-6 motion-reduce:**:animate-none">
        <div className="space-y-2">
          <Skeleton className="h-6 w-44 max-w-full rounded-lg" />
          <Skeleton className="h-3.5 w-64 max-w-full rounded-lg" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-56 rounded-lg" />
        <div className="space-y-3">
          <Skeleton className="h-3 w-28 rounded-lg" />
          {rowWidths.map(([first, second, third]) => (
            <div key={first + "-" + second + "-" + third} className="flex items-center gap-4">
              <Skeleton className="h-3.5 min-w-0" style={{ width: first }} />
              <Skeleton className="h-3.5 min-w-0" style={{ width: second }} />
              <Skeleton className="h-3.5 min-w-0" style={{ width: third }} />
              <Skeleton className="ms-auto h-6 w-14 shrink-0 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
