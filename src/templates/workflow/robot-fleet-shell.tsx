import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bot,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Monitor,
  Moon,
  Route,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Wrench,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { IconTile } from "@/components/reui/icon-tile";
import { ReuiSidebar } from "@/components/reui/sidebar";
import { Button } from "@/components/ui/button";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setGlobalTheme, useGlobalTheme } from "@/components/site/global-theme-store";
import { robotFleetPages } from "./robot-fleet-route";
import { robotFleetTime, robotStatusLabels, type RobotFleetBook } from "./robot-fleet-model";
import "./robot-fleet-shell.css";

const icons = [LayoutDashboard, Bot, Route, MapPin, Wrench, ShieldAlert, Settings];
type Href = (path: string) => string;
type ShellProps = {
  book: RobotFleetBook;
  path: string;
  href: Href;
  operatorName: string;
  children: ReactNode;
  assistant: ReactNode;
  onSignOut: () => void;
};

function UserMenu({ name, href, onSignOut }: { name: string; href: Href; onSignOut: () => void }) {
  const { theme } = useGlobalTheme();
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="robot-fleet-avatar"
          aria-label={`Account menu for ${name}`}
        >
          {initials}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="reui-reference robot-fleet-menu" side="right" align="end">
        <DropdownMenuLabel>{name}</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <a href={href("/settings?tab=team")}>
            <Settings />
            Team and access
          </a>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun />
            Appearance
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="reui-reference robot-fleet-menu">
            <DropdownMenuRadioGroup
              value={theme.mode}
              onValueChange={(mode) => setGlobalTheme({ ...theme, mode })}
            >
              {[
                ["light", "Light", Sun],
                ["dark", "Dark", Moon],
                ["system", "System", Monitor],
              ].map(([value, label, Icon]) => {
                const Glyph = Icon as typeof Sun;
                return (
                  <DropdownMenuRadioItem key={String(value)} value={String(value)}>
                    <Glyph />
                    {String(label)}
                  </DropdownMenuRadioItem>
                );
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Navigation({
  path,
  href,
  name,
  onSearch,
  onSignOut,
}: {
  path: string;
  href: Href;
  name: string;
  onSearch: (trigger: HTMLElement) => void;
  onSignOut: () => void;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  function navigate() {
    if (isMobile) setOpenMobile(false);
  }
  return (
    <ReuiSidebar
      width={44}
      gapWidth={44}
      collapsible="offcanvas"
      className="robot-fleet-rail"
      mobileClassName="robot-fleet-mobile-sections"
      mobileWidth="min(320px, calc(100vw - 24px))"
      mobileTitle="Sections"
      mobileDescription="Fleet console sections."
      mobileShowCloseButton
      header={
        <div className="robot-fleet-rail-cap">
          <a href={href("/dashboard")} onClick={navigate} aria-label="Bricklane fleet home">
            <BrandMark />
          </a>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Search fleet"
            onClick={(event) => onSearch(event.currentTarget)}
          >
            <Search />
          </Button>
        </div>
      }
      footer={
        <div className="robot-fleet-rail-cap">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            onClick={() => {
              navigate();
              onSignOut();
            }}
          >
            <LogOut />
          </Button>
          <UserMenu name={name} href={href} onSignOut={onSignOut} />
        </div>
      }
    >
      <nav className="robot-fleet-nav" aria-label="Fleet sections">
        {robotFleetPages.map((page, index) => {
          const Icon = icons[index];
          const active =
            path === page.path || (page.path !== "/dashboard" && path.startsWith(`${page.path}/`));
          const link = (
            <IconTile asChild variant="outline" size="sm" key={page.path}>
              <a
                className="robot-fleet-nav-link"
                href={href(page.path)}
                aria-label={page.name}
                aria-current={active ? "page" : undefined}
                onClick={navigate}
              >
                <Icon />
                <span>{page.name}</span>
              </a>
            </IconTile>
          );
          return isMobile ? (
            link
          ) : (
            <Tooltip key={page.path}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right" className="reui-reference">
                {page.name}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    </ReuiSidebar>
  );
}

function FleetSearch({
  book,
  href,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  book: RobotFleetBook;
  href: Href;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const [query, setQuery] = useState("");
  const { setOpenMobile } = useSidebar();
  const needle = query.trim().toLowerCase();
  const pages = robotFleetPages.filter((page) => page.name.toLowerCase().includes(needle));
  const robots = book.robots.filter((robot) =>
    `${robot.name} ${robot.id} ${robotStatusLabels[robot.status]}`.toLowerCase().includes(needle),
  );
  const matches = book.missions.filter((mission) =>
    `${mission.id} ${mission.destination} ${book.robots.find((robot) => robot.id === mission.robotId)?.name}`
      .toLowerCase()
      .includes(needle),
  );
  const missions = [...matches]
    .sort((left, right) => right.departureAt.localeCompare(left.departureAt))
    .slice(0, 15);
  function select(path: string) {
    window.location.assign(href(path));
    onOpenChange(false);
    setOpenMobile(false);
    setQuery("");
  }
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search the fleet"
      description="Find a section, robot or delivery run. Use arrow keys and Enter."
      className="reui-reference robot-fleet-command"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <Command shouldFilter={false}>
        <CommandInput
          placeholder="Search robots, runs, places…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>No fleet records match your search.</CommandEmpty>
          {pages.length > 0 && (
            <CommandGroup heading="Sections">
              {pages.map((page) => (
                <CommandItem key={page.path} value={page.path} onSelect={() => select(page.path)}>
                  <Route />
                  {page.name}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {robots.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading={`Robots · ${robots.length}`}>
                {robots.map((robot) => (
                  <CommandItem
                    key={robot.id}
                    value={robot.id}
                    onSelect={() => select(`/robots/${robot.id}`)}
                  >
                    <Bot />
                    <span>{robot.name}</span>
                    <small>{robotStatusLabels[robot.status]}</small>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
          {missions.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading={`Runs · ${missions.length} of ${matches.length}`}>
                {missions.map((mission) => (
                  <CommandItem
                    key={mission.id}
                    value={mission.id}
                    onSelect={() => select(`/missions/${mission.id}`)}
                  >
                    <Route />
                    <span>
                      {mission.id}
                      <small>{mission.destination}</small>
                    </span>
                    <small>{robotFleetTime(mission.departureAt)}</small>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

function ShellBody({ book, path, href, operatorName, children, assistant, onSignOut }: ShellProps) {
  const { openMobile, setOpenMobile, triggerRef } = useSidebar();
  const [searchOpen, setSearchOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const searchOrigin = useRef<HTMLElement | null>(null);
  const assistantTrigger = useRef<HTMLButtonElement>(null);
  const detail = /^\/(?:robots|missions|settings\/roles)\/[^/]+/.test(path);

  function openSearch(trigger: HTMLElement) {
    searchOrigin.current = trigger;
    setSearchOpen(true);
  }
  useEffect(() => {
    const navigated = () => {
      setOpenMobile(false);
      setAssistantOpen(false);
      setSearchOpen(false);
    };
    window.addEventListener("hashchange", navigated);
    return () => window.removeEventListener("hashchange", navigated);
  }, [setOpenMobile]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch(
          document.activeElement instanceof HTMLElement ? document.activeElement : document.body,
        );
      }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, []);

  return (
    <>
      <Navigation
        path={path}
        href={href}
        name={operatorName}
        onSearch={openSearch}
        onSignOut={onSignOut}
      />
      <header className="robot-fleet-mobile-bar">
        <a href={href("/dashboard")} aria-label="Bricklane fleet home">
          <BrandMark />
        </a>
        <div>
          <Button
            ref={assistantTrigger}
            variant="ghost"
            size="icon-sm"
            aria-label="Open fleet assistant"
            onClick={() => setAssistantOpen(true)}
          >
            <Sparkles />
          </Button>
          <Button
            ref={triggerRef}
            variant="ghost"
            size="icon-sm"
            aria-label="Open sections"
            aria-expanded={openMobile}
            onClick={() => setOpenMobile(true)}
          >
            <Menu />
          </Button>
        </div>
      </header>
      <main className="robot-fleet-main" data-detail={detail}>
        <div className="robot-fleet-compact-tools">
          <Button variant="ghost" size="sm" onClick={(event) => openSearch(event.currentTarget)}>
            <Search />
            Search
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(event) => {
              assistantTrigger.current = event.currentTarget;
              setAssistantOpen(true);
            }}
          >
            <Sparkles />
            Fleet assistant
          </Button>
        </div>
        {children}
      </main>
      <aside
        className="robot-fleet-assistant-desktop"
        data-detail={detail}
        aria-label="Fleet assistant"
      >
        {assistant}
      </aside>
      <Sheet open={assistantOpen} onOpenChange={setAssistantOpen}>
        <SheetContent
          className="reui-reference robot-fleet-assistant-sheet"
          side="right"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            assistantTrigger.current?.focus();
          }}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Fleet assistant</SheetTitle>
            <SheetDescription>
              Ask about the shared delivery fleet or review a proposed action.
            </SheetDescription>
          </SheetHeader>
          {assistant}
        </SheetContent>
      </Sheet>
      <FleetSearch
        book={book}
        href={href}
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const previous = searchOrigin.current;
          if (previous?.isConnected && previous.getClientRects().length) previous.focus();
          else triggerRef.current?.focus();
        }}
      />
    </>
  );
}

export function RobotFleetShell(props: ShellProps) {
  return (
    <SidebarProvider className="robot-fleet-shell reui-reference" keyboardShortcut={false}>
      <ShellBody {...props} />
    </SidebarProvider>
  );
}
