import { ReuiSidebar, SidebarNavigation, SidebarRailButton } from "@/components/reui/sidebar";
import { AppShellInset } from "@/components/reui/layout";
import { useState } from "react";
import {
  BarChart3,
  Box,
  ChevronDown,
  Home,
  MessageSquare,
  Plus,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { SidebarMenu, SidebarMenuItem, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import {
  Button,
  CollapseHandle,
  CreateItemDialog,
  HeaderSwitchers,
  Notifications,
  PlaceholderCanvas,
  ReuiMark,
  SearchPalette,
  WorkspaceMenu,
  toast,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./chrome";
import { NewsCard, SystemMonitor } from "./environment";
const sections = [
  {
    name: "Home",
    icon: Home,
    groups: [
      {
        title: "Overview",
        items: ["Dashboard", "Activity Feed", "Quick Stats"],
      },
      { title: "Reporting", items: ["Reports", "Exports"] },
    ],
    footer: "news",
  },
  {
    name: "Inventory",
    icon: Box,
    groups: [
      {
        title: "Catalog",
        items: ["Product Catalog", "Categories", "Customer Reviews"],
      },
      {
        title: "Operations",
        items: ["Transactions", "Suppliers", "Warehouses", "Stock Alerts"],
      },
    ],
    footer: "storage",
  },
  {
    name: "Orders",
    icon: ShoppingCart,
    groups: [
      {
        title: "Orders",
        items: ["All Orders", "Pending", "In Progress", "Completed", "Returns"],
      },
      { title: "Payments", items: ["Invoices", "Refunds"] },
    ],
    footer: "metrics",
  },
  {
    name: "Customers",
    icon: Users,
    groups: [
      { title: "Customers", items: ["Directory", "Segments", "Companies"] },
      { title: "Engagement", items: ["Reviews", "Messages", "Loyalty"] },
    ],
    footer: "metrics",
  },
  {
    name: "Messages",
    icon: MessageSquare,
    groups: [
      {
        title: "Inbox",
        items: ["All Messages", "Unread", "Starred", "Archived"],
      },
      { title: "Channels", items: ["Support", "Sales", "Internal"] },
    ],
    footer: "news",
  },
  {
    name: "Analytics",
    icon: BarChart3,
    groups: [
      {
        title: "Insights",
        items: ["Overview", "Revenue", "Customers", "Products"],
      },
      { title: "Reports", items: ["Saved Reports", "Scheduled Exports"] },
    ],
    footer: "metrics",
  },
  {
    name: "Settings",
    icon: Settings,
    groups: [
      {
        title: "Workspace",
        items: ["General", "Members", "Billing", "Integrations"],
      },
      { title: "Security", items: ["Access Control", "Audit Log", "API Keys"] },
    ],
    footer: "storage",
  },
];

const searchPages = new Map<string, { section: number; page: string }>(
  sections.flatMap(({ name, groups }, section) =>
    groups.flatMap(({ items }) =>
      items.map((page) => [`${name} · ${page}`, { section, page }] as const),
    ),
  ),
);
const searchRoutes = [...searchPages.keys()];

export default function InventoryShell() {
  const { isMobile, setOpenMobile, triggerRef } = useSidebar();
  const [{ section, page }, setSelection] = useState({ section: 1, page: "Product Catalog" });
  const [hidden, setHidden] = useState(false);
  const [create, setCreate] = useState(false);
  const [usage, setUsage] = useState(74);
  const current = sections[section];

  function selectSearchPage(label: string) {
    const destination = searchPages.get(label);
    if (!destination) return;
    setSelection(destination);
    setHidden(false);
  }

  return (
    <div className="shell-reference bg-muted/20" data-shell-variant="8">
      <ReuiSidebar width={64} collapsible="none" className="shell-icon-rail wide">
        <ReuiMark />
        <nav className="mt-5" aria-label="Inventory sections">
          <SidebarMenu className="shell-theme-navigation inventory-rail-navigation gap-1.5">
            {sections.map(({ name, icon: Icon, groups }, index) => (
              <SidebarMenuItem key={name}>
                <SidebarRailButton label={`${name} section`} active={index === section}>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${name} section`}
                    aria-current={index === section ? "page" : undefined}
                    onClick={(event) => {
                      setSelection({ section: index, page: groups[0].items[0] });
                      setHidden(false);
                      if (isMobile) {
                        triggerRef.current = event.currentTarget;
                        setOpenMobile(true);
                      }
                    }}
                  >
                    <Icon />
                  </Button>
                </SidebarRailButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </nav>
        <div className="mt-auto">
          <WorkspaceMenu collapsed user />
        </div>
      </ReuiSidebar>
      <AppShellInset className="shell-content-frame inset">
        <header className="shell-header inventory-header border-b">
          <div className="inventory-switchers min-w-0">
            <HeaderSwitchers initialApp="Inventory" />
          </div>
          {!isMobile && (
            <div className="min-w-0 flex-1 md:max-w-48 lg:max-w-80">
              <SearchPalette routes={searchRoutes} onSelect={selectSearchPage} />
            </div>
          )}
          <div className="inventory-header-actions flex shrink-0 items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="inventory-create h-7 text-xs">
                  <Plus />
                  Create
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  {["New product", "New order", "New customer", "New report"].map((n) => (
                    <DropdownMenuItem key={n} onSelect={() => setCreate(true)}>
                      {n}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Notifications drawer />
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          {(isMobile || !hidden) && (
            <ReuiSidebar
              width={200}
              collapsible={isMobile ? "offcanvas" : "none"}
              className="shell-secondary !w-[200px]"
              aria-label={`${current.name} navigation`}
              mobileTitle={`${current.name} navigation`}
              mobileDescription="Browse pages in this section."
              mobileClassName="reui-reference pt-10"
              mobileWidth="min(18rem, 90vw)"
            >
              {isMobile && <p className="border-b px-3 pb-3 font-medium">{current.name}</p>}
              <div className="shell-scroll min-h-0 flex-1 overflow-y-auto">
                {current.groups.map((group) => (
                  <section className="border-b px-2 py-3 last:border-b-0" key={group.title}>
                    <p className="mb-1.5 px-1 text-[9px] uppercase text-muted-foreground">
                      {group.title}
                    </p>
                    <SidebarNavigation
                      className="inventory-section-navigation"
                      collapsed={false}
                      active={page}
                      onSelect={(item) => setSelection({ section, page: item })}
                      items={group.items.map((label) => ({
                        label,
                        icon: <Box className="size-3.5" />,
                        badge:
                          label === "Customer Reviews"
                            ? "20"
                            : label === "Stock Alerts"
                              ? "4"
                              : undefined,
                      }))}
                    />
                  </section>
                ))}
              </div>
              {current.footer === "news" ? (
                <NewsCard />
              ) : current.footer === "storage" ? (
                <div className="border-t p-3">
                  <p className="text-[10px] font-medium text-[var(--chart-4)]">Storage Usage</p>
                  <p className="mb-2 mt-1.5 text-[10px] leading-4 text-muted-foreground">
                    Warehouse capacity across all locations
                  </p>
                  <Progress
                    value={usage}
                    className="h-1 [&_[data-slot=progress-indicator]]:bg-[var(--chart-4)]"
                  />
                  <div className="mt-2 flex justify-between text-[10px]">
                    <span>
                      <strong className="font-medium">{usage}%</strong> Used
                    </span>
                    <span>
                      <strong className="font-medium">{100 - usage}%</strong> Free
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="mt-2 h-5 px-0 text-[9px] text-muted-foreground"
                    onClick={() => {
                      setUsage(usage === 74 ? 42 : 74);
                      toast.success("Storage report refreshed");
                    }}
                  >
                    Refresh usage
                  </Button>
                </div>
              ) : (
                <div className="border-t p-3">
                  <p className="mb-2 text-[10px] font-medium">Live Metrics</p>
                  {[
                    ["Orders today", "128"],
                    ["Active customers", "2,450"],
                    ["Conversion", "4.2%"],
                  ].map(([name, value]) => (
                    <div className="flex justify-between py-1.5 text-[10px]" key={name}>
                      <span className="text-muted-foreground">{name}</span>
                      <span>{value}</span>
                    </div>
                  ))}
                  <div className="mt-2">
                    <SystemMonitor />
                  </div>
                </div>
              )}
              {!isMobile && (
                <CollapseHandle
                  label="inner sidebar"
                  collapsed={false}
                  onToggle={() => setHidden(true)}
                />
              )}
            </ReuiSidebar>
          )}
          {!isMobile && hidden && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="mt-3"
              aria-label="Expand inner sidebar"
              onClick={() => setHidden(false)}
            >
              <ChevronDown />
            </Button>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-2 px-3 pt-3 md:px-4">
              {isMobile && (
                <SidebarTrigger
                  aria-label="Open section navigation"
                  className="shrink-0"
                  onClick={(event) => {
                    triggerRef.current = event.currentTarget;
                  }}
                />
              )}
              <h1 className="min-w-0 flex-1 text-base font-semibold [overflow-wrap:anywhere]">
                {page}
              </h1>
              {isMobile && (
                <SearchPalette iconOnly routes={searchRoutes} onSelect={selectSearchPage} />
              )}
            </div>
            <PlaceholderCanvas rows={2} solid />
          </div>
        </div>
      </AppShellInset>
      <CreateItemDialog
        title={`Create ${current.name.toLowerCase()} item`}
        open={create}
        onOpenChange={setCreate}
        onCreate={(name) => toast.success(`${name} created`)}
      />
    </div>
  );
}
