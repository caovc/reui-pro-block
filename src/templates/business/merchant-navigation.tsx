import { useState } from "react";
import {
  ChartNoAxesCombined,
  Circle,
  Ellipsis,
  House,
  Layers3,
  LogOut,
  PanelLeftClose,
  Percent,
  Settings,
  ShoppingCart,
  Store,
  UserRound,
} from "lucide-react";
import { ReuiSidebar, SidebarCollection, SidebarNavigation } from "@/components/reui/sidebar";
import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/reui/badge";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createCategoryForecast } from "@/blocks/data/grid-advanced-category-forecast-model";
import { Button } from "@/components/ui/button";

import { merchantPages } from "./merchant-route";

const groups = [
  { label: "Plan", icon: <ChartNoAxesCombined />, children: ["Sales & Margin", "Forecast"] },
  { label: "Assortment", icon: <Layers3 />, children: ["Lines", "Mix"] },
  { label: "Buying", icon: <ShoppingCart />, children: ["Open-to-Buy", "Orders"] },
  { label: "Stores", icon: <Store />, children: ["Performance", "Store P&L"] },
];
const initialPins = createCategoryForecast().lines.slice(0, 3);
const pinPhases = ["New", "Core", "Exit"];

export function MerchantNavigation({
  path,
  href,
  profileName,
  chain,
  chains,
  selectChain,
  onSignOut,
}: {
  path: string;
  href: (path: string) => string;
  profileName: string;
  chain: string;
  chains: string[];
  selectChain: (name: string) => void;
  onSignOut: () => void;
}) {
  const { toggleSidebar, isMobile, setOpenMobile, state } = useSidebar();
  const expanded = isMobile || state === "expanded";
  const [pins, setPins] = useState(initialPins);
  const active = Object.entries(merchantPages).find(([, url]) => url === path)?.[0] ?? "";
  const jump = (url: string) => {
    location.hash = href(url);
    if (isMobile) setOpenMobile(false);
  };
  const link = (label: string, url: string, icon: React.ReactNode) => (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={path === url} tooltip={label}>
        <a
          href={href(url)}
          onClick={() => isMobile && setOpenMobile(false)}
          aria-current={path === url ? "page" : undefined}
        >
          {icon}
          <span>{label}</span>
        </a>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
  const header = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton aria-label={chain + ", switch retail chain"}>
          <BrandMark />
          <strong>{chain}</strong>
          <Ellipsis className="ml-auto" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Retail chains</DropdownMenuLabel>
        {chains.map((name) => (
          <DropdownMenuItem key={name} onSelect={() => selectChain(name)}>
            {name}
            {name === chain ? " ✓" : ""}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const footer = (
    <SidebarMenu>
      {link("Settings", "/settings/profile", <Settings />)}
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton aria-label={profileName + ", open user menu"}>
              <UserRound />
              <span>{profileName}</span>
              <Ellipsis className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>{profileName}</DropdownMenuLabel>
            {["Profile", "Preferences"].map((label) => (
              <DropdownMenuItem key={label} asChild>
                <a
                  href={href("/settings/" + label.toLowerCase())}
                  onClick={() => isMobile && setOpenMobile(false)}
                >
                  {label}
                </a>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                if (isMobile) setOpenMobile(false);
                onSignOut();
              }}
            >
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      {!isMobile && (
        <SidebarMenuItem>
          <SidebarMenuButton
            onClick={toggleSidebar}
            aria-label={state === "expanded" ? "Collapse sidebar" : "Expand sidebar"}
          >
            <PanelLeftClose />
            <span>Collapse</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )}
    </SidebarMenu>
  );
  return (
    <ReuiSidebar
      width={256}
      className="merchant-sidebar"
      mobileClassName="merchant-sidebar"
      header={header}
      footer={footer}
      mobileTitle="Merchant navigation"
    >
      <nav aria-label="Planning" className="merchant-planning">
        {expanded && <div className="merchant-nav-label">Planning</div>}
        <SidebarMenu>{link("Home", "/home", <House />)}</SidebarMenu>
        <SidebarNavigation
          items={groups}
          active={active}
          onSelect={(label) => jump(merchantPages[label as keyof typeof merchantPages])}
          childHref={(label) => href(merchantPages[label as keyof typeof merchantPages])}
        />
        <SidebarMenu>{link("Promo", "/promo", <Percent />)}</SidebarMenu>
        {expanded && (
          <SidebarCollection
            label="Pinned Plans"
            onSelect={(name) => {
              const pin = pins.find((p) => p.name === name);
              if (pin) jump("/plan/forecast?line=" + pin.id);
            }}
            rows={pins.map((pin) => {
              const to = "/plan/forecast?line=" + pin.id;
              return {
                label: pin.name,
                icon: <Circle className="size-2! fill-current text-emerald-500" />,
                badge: <Badge variant="secondary">{pinPhases[initialPins.indexOf(pin)]}</Badge>,
                href: href(to),
                actions: (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={"Actions for " + pin.name}
                        className="merchant-pin-action"
                      >
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onSelect={() => jump(to)}>Open</DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          setPins((current) => current.filter((p) => p.id !== pin.id))
                        }
                      >
                        Unpin
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ),
              };
            })}
          />
        )}
      </nav>
    </ReuiSidebar>
  );
}
