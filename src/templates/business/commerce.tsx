import { OrderEditor } from "./order-editor";
import { MotionPolicyProvider } from "@/components/ui/motion-policy";
import { catalogSeed, type CatalogProduct } from "./catalog-data";
import { useCallback, useEffect, useRef, useState } from "react";
import { MoreHorizontal, Star } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import "./commerce-settings-header.css";
import "./manifest-settings-layout.css";
import {
  Shell,
  Heading,
  Panel,
  Card,
  CardContent,
  Button,
  Badge,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  RecordDialog,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DataTable,
  Bars,
  exportCsv,
  toast,
} from "./shared";
import { ProductCatalog, ProductEditor } from "./catalog";
import { Auth } from "./auth";
import bag from "./assets/product-4.svg";
import jacket from "./assets/product-6.svg";
import shoes from "./assets/product-3.svg";
import shirt from "./assets/product-1.svg";
import headphones from "./assets/product-8.svg";
import { CommerceGeneralSettings } from "./commerce-settings-general";
import { useCommerceGeneralSettingsModel } from "./commerce-settings-general-model";
import type { CommerceDemoDataAction } from "./commerce-settings-general-data";
import { CommerceSettingsPage } from "./commerce-settings-domains";
import { useCommerceSettingsModel } from "./commerce-settings-model";
import { useCommerceSettingsRoute } from "./commerce-settings-route";
import {
  commerceSectionForLabel,
  commerceSettingsHref,
  commerceSettingsNavigation,
} from "./commerce-settings-route-model";
import { applyCommerceDemoData } from "./commerce-settings-demo-data";
import { CommerceAccountMenuContent, CommerceAccountSettings } from "./commerce-account-settings";
import { useCommerceAccountSettingsModel } from "./commerce-account-model";
import { useCommerceAccountRoute } from "./commerce-account-route";
import { useSurgeRoute } from "./surge-route";
import { SurgeDashboard } from "./surge-dashboard";
import { useSurgeReportingPeriod } from "./surge-reporting-period";
import { SurgeOperations } from "./surge-operations";
import { SurgePurchaseOrders } from "./surge-purchase-orders";
import { useSurgePurchaseOrdersState } from "./surge-purchase-orders-model";
import { useSurgeOperationsState } from "./surge-operations-model";
import { SurgeBreadcrumb, SurgeSidebarAccount } from "./surge-shell-chrome";
import { ManifestAuth } from "./manifest-auth";
import { ManifestDashboard } from "./manifest-dashboard";
import { useManifestRoute } from "./manifest-route";
import { ManifestInventory, ManifestInventoryBreadcrumb } from "./manifest-inventory";
import {
  createManifestCommerceState,
  manifestInventoryProducts,
  manifestInventoryCatalog,
  restockManifestProduct,
  saveManifestCatalogProduct,
  type ManifestInventoryBook,
} from "./manifest-inventory-model";

type Product = {
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  image: string;
};
const customerHeaders = ["Customer", "Email", "Orders", "Total spent"];
const orderHeaders = ["Order", "Customer", "Total", "Payment", "Fulfillment"];
const initial: Product[] = [
  {
    name: "Merino Ribbed Beanie",
    sku: "AC-1240",
    category: "Accessories",
    price: 39,
    stock: 28,
    image: headphones,
  },
  {
    name: "Merino Ribbed Beanie",
    sku: "AC-1241",
    category: "Accessories",
    price: 36,
    stock: 76,
    image: headphones,
  },
  { name: "Canvas Weekender", sku: "BG-2203", category: "Bags", price: 189, stock: 45, image: bag },
  {
    name: "Relaxed Denim Jacket",
    sku: "OW-4021",
    category: "Outerwear",
    price: 128,
    stock: 12,
    image: jacket,
  },
  {
    name: "Everyday Running Shoes",
    sku: "FW-1122",
    category: "Footwear",
    price: 149,
    stock: 0,
    image: shoes,
  },
  {
    name: "Cotton Oxford Shirt",
    sku: "AP-3102",
    category: "Apparel",
    price: 79,
    stock: 54,
    image: shirt,
  },
];

export default function CommerceTemplate({ id }: { id: string }) {
  const hasCommerceNavigation = id === "surge" || id === "manifest";
  const [logged, setLogged] = useState(id !== "manifest");
  const applyDefaultViewOnLogin = useRef(false);
  const generalSettings = useCommerceGeneralSettingsModel();
  const settingsModel = useCommerceSettingsModel();
  const routing = useCommerceSettingsRoute(id);
  const accountRouting = useCommerceAccountRoute(id);
  const surgeRouting = useSurgeRoute(id === "surge");
  const manifestRouting = useManifestRoute(id === "manifest");
  const surgeReporting = useSurgeReportingPeriod();
  const surgeOperations = useSurgeOperationsState();
  const purchaseOrders = useSurgePurchaseOrdersState();
  const account = useCommerceAccountSettingsModel();
  const accountModel = { ...account, section: accountRouting.section ?? account.section };
  const [page, setPage] = useState("Dashboard");
  const active = accountRouting.section
    ? "Account"
    : routing.section
      ? "Settings"
      : id === "surge"
        ? (surgeRouting.page ?? page)
        : id === "manifest"
          ? (manifestRouting.page ?? page)
          : page;
  const setActive = (next: string) => {
    if (next === "Profile" || next === "Preferences" || next === "Security") {
      const section =
        next === "Profile" ? "profile" : next === "Preferences" ? "preferences" : "security";
      account.setSection(section);
      if (id === "surge") surgeRouting.navigate(next);
      else if (id === "manifest") manifestRouting.navigate(next);
      else accountRouting.navigate(section);
      return;
    }
    const section = next === "Settings" ? "general" : commerceSectionForLabel(next);
    if (section) {
      if (id === "manifest") manifestRouting.navigate(next === "Settings" ? "General" : next);
      else routing.navigate(section);
    } else {
      setPage(next);
      if (id === "surge") surgeRouting.navigate(next);
      else if (id === "manifest") manifestRouting.navigate(next);
      else routing.navigate(null);
    }
  };
  const [commerceProducts, setProducts] = useState(initial);
  const [manifestStore, setManifestStore] = useState(() =>
    createManifestCommerceState(initial, catalogSeed),
  );
  const manifestInventory = manifestStore.book;
  const setManifestInventory = (
    update: ManifestInventoryBook | ((current: ManifestInventoryBook) => ManifestInventoryBook),
  ) => {
    setManifestStore((current) => ({
      ...current,
      book: typeof update === "function" ? update(current.book) : update,
    }));
  };
  const products =
    id === "manifest"
      ? manifestInventoryProducts(manifestInventory, manifestStore.products)
      : commerceProducts;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All products");
  const [create, setCreate] = useState(false);
  const [commerceCatalog, setCatalog] = useState(catalogSeed);
  const catalog =
    id === "manifest"
      ? manifestInventoryCatalog(manifestInventory, manifestStore.catalog)
      : commerceCatalog;
  const [editing, setEditing] = useState<CatalogProduct | undefined>();
  const [editor, setEditor] = useState(false);
  const productEditorVisible =
    editor || surgeRouting.createProduct || manifestRouting.createProduct;
  const [orderEditor, setOrderEditor] = useState(false);
  const [detail, setDetail] = useState<Product | null>(null);
  const [orders, setOrders] = useState([
    ["#MF-1038", "Maya Thompson", "$189.00", "Paid", "Unfulfilled"],
    ["#MF-1037", "Alexander Reed", "$278.00", "Paid", "Fulfilled"],
    ["#MF-1036", "Sofia Bennett", "$79.00", "Pending", "Unfulfilled"],
    ["#MF-1035", "Lucas Chen", "$447.00", "Paid", "Fulfilled"],
  ]);
  const [viewedOrderNumber, setViewedOrderNumber] = useState("");
  const [orderRecordOpen, setOrderRecordOpen] = useState(false);
  const orderSearchInput = useRef<HTMLInputElement>(null);
  const orderOpener = useRef<HTMLButtonElement>(null);
  const viewedOrder = orders.find(([number]) => number === viewedOrderNumber);
  const [customers, setCustomers] = useState([
    ["Maya Thompson", "maya@example.com", "8", "$1,240"],
    ["Alexander Reed", "alex@example.com", "5", "$889"],
    ["Sofia Bennett", "sofia@example.com", "3", "$428"],
    ["Lucas Chen", "lucas@example.com", "12", "$2,140"],
  ]);
  const tableRowsForExport = useRef<() => string[][]>(null);
  const closeTransientForms = useCallback(() => {
    setCreate(false);
    setDetail(null);
    setEditing(undefined);
    setEditor(false);
    setOrderEditor(false);
    setOrderRecordOpen(false);
  }, []);
  useEffect(() => {
    // Browser history changes bypass sidebar onSelect. Close transient record
    // forms at that external navigation event; keep settings models mounted.
    window.addEventListener("hashchange", closeTransientForms);
    window.addEventListener("popstate", closeTransientForms);
    return () => {
      window.removeEventListener("hashchange", closeTransientForms);
      window.removeEventListener("popstate", closeTransientForms);
    };
  }, [closeTransientForms]);
  const demoDefaults = useRef({
    products: structuredClone(initial),
    catalog: structuredClone(catalogSeed),
    orders: structuredClone(orders),
    customers: structuredClone(customers),
  });
  const changeDemoData = (action: CommerceDemoDataAction) => {
    setProducts((current) => applyCommerceDemoData(action, current, demoDefaults.current.products));
    setCatalog((current) => applyCommerceDemoData(action, current, demoDefaults.current.catalog));
    setOrders((current) => applyCommerceDemoData(action, current, demoDefaults.current.orders));
    setCustomers((current) =>
      applyCommerceDemoData(action, current, demoDefaults.current.customers),
    );
    setDetail(null);
    setEditing(undefined);
    setEditor(false);
    setOrderEditor(false);
    toast.success(
      action === "load"
        ? "Empty demo collections filled"
        : action === "reset"
          ? "Demo collections reset"
          : "Demo collections cleared",
    );
  };
  const settingsLabel = routing.section ? commerceSettingsNavigation[routing.section] : null;
  const items = [
    "Dashboard",
    "Orders",
    "Products",
    "Inventory",
    "Customers",
    "Categories",
    "Promotions",
    "Reviews",
    "Analytics",
    "Settings",
  ];
  const visible = products.filter(
    (p) =>
      (p.name + " " + p.sku + " " + p.category).toLowerCase().includes(query.toLowerCase()) &&
      (filter === "All products" ||
        (filter === "In stock" && p.stock >= 40) ||
        (filter === "Low stock" && p.stock > 0 && p.stock < 40) ||
        (filter === "Out of stock" && p.stock === 0)),
  );
  function signOutOfPreview() {
    applyDefaultViewOnLogin.current = true;
    closeTransientForms();
    setQuery("");
    if (id === "surge") surgeRouting.navigate("Dashboard");
    else if (id === "manifest") manifestRouting.navigate("Dashboard");
    else accountRouting.navigate(null);
    setLogged(false);
  }
  function signInToPreview() {
    closeTransientForms();
    setQuery("");
    // First sign-in still honors an explicit account/store deep link. After a
    // local sign-out, the selected default view wins over restored owned routes.
    if (applyDefaultViewOnLogin.current) {
      if (id === "surge") surgeRouting.navigate(account.preferences.defaultView);
      else if (id === "manifest") manifestRouting.navigate(account.preferences.defaultView);
      else accountRouting.navigate(null);
    }
    setPage(account.preferences.defaultView);
    applyDefaultViewOnLogin.current = false;
    setLogged(true);
  }
  function createSurgeProduct() {
    setEditing(undefined);
    setEditor(true);
    surgeRouting.navigate("New product");
  }
  function createManifestProduct() {
    setEditing(undefined);
    setEditor(true);
    manifestRouting.navigate("New product");
  }
  if (!logged) {
    return id === "manifest" ? (
      <ManifestAuth onLogin={signInToPreview} />
    ) : (
      <Auth id={id} onLogin={signInToPreview} />
    );
  }
  const stockTable = (
    <>
      <div className="bt-toolbar">
        <div className="bt-tabs-scroll">
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList variant="line">
              {["All products", "In stock", "Low stock", "Out of stock"].map((x) => (
                <TabsTrigger value={x} key={x}>
                  {x}
                  <Badge variant="secondary">
                    {x === "All products"
                      ? products.length
                      : products.filter((p) =>
                          x === "In stock"
                            ? p.stock >= 40
                            : x === "Low stock"
                              ? p.stock > 0 && p.stock < 40
                              : p.stock === 0,
                        ).length}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <Input
          aria-label="Search products"
          placeholder="Search products..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <DataTable
        onReset={() => {
          setQuery("");
          setFilter("All products");
        }}
        columns={["Product", "Category", "Price", "Stock", "Status", "Rating"]}
        rows={visible.map((p) => [
          <span key="product" className="bt-product-name">
            <img className="bt-product-image" src={p.image} alt="" />
            <span className="bt-table-title">
              {p.name}
              <small className="bt-table-sub">{p.sku} · Maven & Co.</small>
            </span>
          </span>,
          p.category,
          `$${p.price}`,
          String(p.stock),
          <Badge key="stock" variant="outline">
            {p.stock === 0 ? "Out of stock" : p.stock < 40 ? "Low stock" : "In stock"}
          </Badge>,
          <span key="rating" className="bt-pills">
            {[0, 1, 2, 3, 4].map((x) => (
              <Star key={x} size={12} fill="var(--bt-amber)" stroke="var(--bt-amber)" />
            ))}
          </span>,
        ])}
        onRow={(i) => setDetail(visible[i])}
      />
    </>
  );
  const shell = (
    <Shell
      id={id}
      brand={generalSettings.headerName}
      sidebarSide={account.preferences.sidebarPosition === "Right" ? "right" : "left"}
      reduceAnimations={account.preferences.reduceAnimations}
      showTooltips={account.preferences.showTooltips}
      account={{
        name: account.identity.name,
        organisation: account.identity.email,
        photo: account.identity.avatar ?? undefined,
      }}
      accountMenuContent={
        <CommerceAccountMenuContent
          model={account}
          onSignOut={signOutOfPreview}
          onSelect={(section) => {
            account.setSection(section);
            accountRouting.navigate(section);
          }}
        />
      }
      surgeSidebarAccount={
        id === "surge" ? (
          <SurgeSidebarAccount
            account={{
              name: account.identity.name,
              organisation: account.identity.email,
              photo: account.identity.avatar ?? undefined,
            }}
            pageHref={surgeRouting.href}
            side={account.preferences.sidebarPosition === "Right" ? "right" : "left"}
            showTooltips={account.preferences.showTooltips}
            onNavigate={(section) => {
              account.setSection(section);
              surgeRouting.navigate(
                section === "profile"
                  ? "Profile"
                  : section === "preferences"
                    ? "Preferences"
                    : "Security",
              );
            }}
            onSignOut={signOutOfPreview}
          />
        ) : undefined
      }
      manifestSidebarAccount={
        id === "manifest" ? (
          <SurgeSidebarAccount
            account={{
              name: account.identity.name,
              organisation: account.identity.email,
              photo: account.identity.avatar ?? undefined,
            }}
            pageHref={manifestRouting.href}
            side={account.preferences.sidebarPosition === "Right" ? "right" : "left"}
            showTooltips={account.preferences.showTooltips}
            onNavigate={(section) => {
              account.setSection(section);
              manifestRouting.navigate(
                section === "profile"
                  ? "Profile"
                  : section === "preferences"
                    ? "Preferences"
                    : "Security",
              );
            }}
            onSignOut={signOutOfPreview}
          />
        ) : undefined
      }
      pageHref={
        id === "surge" ? surgeRouting.href : id === "manifest" ? manifestRouting.href : undefined
      }
      active={
        settingsLabel ??
        (productEditorVisible
          ? "Products"
          : orderEditor
            ? "Orders"
            : hasCommerceNavigation && active === "Inventory"
              ? "Stock ledger"
              : hasCommerceNavigation && active === "Customers"
                ? "All customers"
                : active)
      }
      setActive={(x) => {
        setActive(x);
        setQuery("");
        setEditor(false);
        setOrderEditor(false);
      }}
      items={items}
      navGroups={
        hasCommerceNavigation
          ? {
              Inventory: ["Stock ledger", "Reorder queue", "Purchase orders"],
              Customers: ["All customers", "Groups"],
              Settings: Object.values(commerceSettingsNavigation),
            }
          : { Settings: Object.values(commerceSettingsNavigation) }
      }
      topWrapper={hasCommerceNavigation || settingsLabel ? "div" : "span"}
      top={
        id === "surge" ? (
          <SurgeBreadcrumb
            storeName={generalSettings.headerName}
            page={
              accountRouting.section
                ? ""
                : (settingsLabel ??
                  (productEditorVisible ? "Products" : orderEditor ? "Orders" : active))
            }
            href={surgeRouting.href}
            onNavigate={setActive}
          />
        ) : id === "manifest" &&
          !accountRouting.section &&
          !routing.section &&
          ["Inventory", "Reorder queue", "Purchase orders"].includes(active) ? (
          <ManifestInventoryBreadcrumb
            storeName={generalSettings.headerName}
            page={active}
            href={manifestRouting.href}
            onNavigate={setActive}
          />
        ) : id === "manifest" ? (
          <SurgeBreadcrumb
            storeName={generalSettings.headerName}
            page={
              accountRouting.section
                ? ""
                : (settingsLabel ??
                  (productEditorVisible ? "Products" : orderEditor ? "Orders" : active))
            }
            href={manifestRouting.href}
            onNavigate={setActive}
          />
        ) : accountRouting.section ? (
          <span>{generalSettings.headerName}</span>
        ) : settingsLabel ? (
          <Breadcrumb
            className="commerce-settings-breadcrumb"
            aria-label="Store settings breadcrumb"
          >
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="commerce-settings-breadcrumb-context">
                <BreadcrumbLink
                  href={commerceSettingsHref(window.location.hash, id, null)}
                  onClick={(event) => {
                    if (
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    setActive("Dashboard");
                  }}
                >
                  {generalSettings.headerName}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="commerce-settings-breadcrumb-context">
                /
              </BreadcrumbSeparator>
              <BreadcrumbItem className="commerce-settings-breadcrumb-context">
                <BreadcrumbLink href={routing.href("general")}>Settings</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="commerce-settings-breadcrumb-context">
                /
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage>{settingsLabel}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        ) : (
          <span>
            {generalSettings.headerName} <span className="text-muted-foreground"> / </span>{" "}
            {editor ? "Products" : orderEditor ? "Orders" : active}
          </span>
        )
      }
      footer={
        <div className="bt-info">
          <strong>Multi-theme support is here</strong>Switch between workspace themes and tailor
          your store.
          <Button variant="link" size="sm" onClick={() => setActive("Settings")}>
            Read more
          </Button>
        </div>
      }
    >
      {accountRouting.section ? (
        <CommerceAccountSettings
          model={accountModel}
          sectionHref={accountRouting.href}
          onSectionChange={accountRouting.navigate}
        />
      ) : orderEditor && !routing.section ? (
        <OrderEditor
          products={catalog}
          customers={customers}
          onCancel={() => {
            setOrderEditor(false);
            setActive("Orders");
          }}
          onSave={(order) => {
            setOrders((current) => [
              [
                `#MF-${1039 + current.length}`,
                order.customer,
                `$${(order.total / 100).toFixed(2)}`,
                "Pending",
                "Unfulfilled",
              ],
              ...current,
            ]);
            setOrderEditor(false);
            setActive("Orders");
            setQuery("");
            toast.success("Order created");
          }}
        />
      ) : productEditorVisible && !routing.section ? (
        <ProductEditor
          product={editing}
          onCancel={() => {
            setEditor(false);
            if (id === "surge" && surgeRouting.createProduct) setActive("Products");
            else if (id === "manifest" && manifestRouting.createProduct) setActive("Products");
          }}
          onSave={(p) => {
            if (id === "manifest") {
              const operationId = `catalog-save:${crypto.randomUUID()}`;
              try {
                saveManifestCatalogProduct(manifestStore, p, editing, operationId);
                setManifestStore((current) =>
                  saveManifestCatalogProduct(current, p, editing, operationId),
                );
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : "Could not save the inventory product.",
                );
                return;
              }
            } else {
              setCatalog((rows) =>
                editing ? rows.map((r) => (r === editing ? p : r)) : [p, ...rows],
              );
            }
            setEditor(false);
            setActive("Products");
          }}
        />
      ) : active === "Products" ? (
        <ProductCatalog
          products={catalog}
          onCreate={() => {
            if (id === "surge") createSurgeProduct();
            else if (id === "manifest") createManifestProduct();
            else {
              setEditing(undefined);
              setEditor(true);
            }
          }}
          onEdit={(p) => {
            setEditing(p);
            setEditor(true);
          }}
        />
      ) : active === "Settings" ? (
        routing.section === "general" || !routing.section ? (
          <CommerceGeneralSettings
            model={generalSettings}
            onDemoDataAction={id === "surge" ? changeDemoData : undefined}
          />
        ) : (
          <CommerceSettingsPage
            section={routing.section}
            model={settingsModel}
            orderUsage={{ count: orders.length, label: "Orders in this preview" }}
          />
        )
      ) : id === "manifest" &&
        ["Inventory", "Reorder queue", "Purchase orders"].includes(active) ? (
        <ManifestInventory
          key={active}
          page={active}
          book={manifestInventory}
          onCommit={setManifestInventory}
          href={manifestRouting.href}
        />
      ) : id === "surge" && active === "Purchase orders" ? (
        <SurgePurchaseOrders
          model={purchaseOrders}
          products={products}
          onProductsChange={setProducts}
        />
      ) : (id === "surge" && active === "Reorder queue") ||
        (hasCommerceNavigation && active === "Groups") ? (
        <SurgeOperations
          page={active}
          products={products}
          customers={customers}
          catalog={catalog}
          model={surgeOperations}
          onOpenProduct={setDetail}
        />
      ) : id === "surge" && active === "Dashboard" ? (
        <SurgeDashboard
          storeName={generalSettings.headerName}
          products={products}
          filter={filter}
          onFilterChange={setFilter}
          query={query}
          onQueryChange={setQuery}
          newProductHref={surgeRouting.href("New product")}
          onCreateProduct={createSurgeProduct}
          onOpenProduct={setDetail}
          onViewCategories={() => setActive("Categories")}
          onViewCategory={(name) => {
            setActive("Products");
            setQuery(name);
          }}
          onExport={() =>
            exportCsv("products", [
              ["Product", "Category", "Price", "Stock"],
              ...products.map((p) => [p.name, p.category, String(p.price), String(p.stock)]),
            ])
          }
          reporting={surgeReporting}
        />
      ) : id === "manifest" && active === "Dashboard" ? (
        <ManifestDashboard
          storeName={generalSettings.headerName}
          products={products}
          filter={filter}
          onFilterChange={setFilter}
          query={query}
          onQueryChange={setQuery}
          newProductHref={manifestRouting.href("New product")}
          onCreateProduct={createManifestProduct}
          onOpenProduct={setDetail}
          categoriesHref={manifestRouting.href("Categories")}
          onViewCategories={() => setActive("Categories")}
          onViewCategory={(name) => {
            setActive("Products");
            setQuery(name);
          }}
          onExport={() =>
            exportCsv("products", [
              ["Product", "Category", "Price", "Stock"],
              ...products.map((p) => [p.name, p.category, String(p.price), String(p.stock)]),
            ])
          }
          reporting={surgeReporting}
        />
      ) : (
        <>
          <Heading
            title={active === "Dashboard" ? `Welcome to ${generalSettings.headerName}` : active}
            action={
              active === "Orders"
                ? "New order"
                : active === "Customers"
                  ? "Add customer"
                  : ["Dashboard", "Products", "Inventory"].includes(active)
                    ? "New product"
                    : undefined
            }
            onAction={() => {
              if (["Dashboard", "Products", "Inventory"].includes(active)) {
                setEditing(undefined);
                setEditor(true);
              } else if (active === "Orders") setOrderEditor(true);
              else setCreate(true);
            }}
            date="Sep 23 - Oct 22"
            onExport={() => {
              if (active === "Orders" || active === "Customers") {
                const headers = active === "Orders" ? orderHeaders : customerHeaders;
                exportCsv(active.toLowerCase(), [
                  headers,
                  ...(tableRowsForExport.current?.() ?? []),
                ]);
                return;
              }
              exportCsv("products", [
                ["Product", "Category", "Price", "Stock"],
                ...products.map((p) => [p.name, p.category, String(p.price), String(p.stock)]),
              ]);
            }}
          />
          {["Dashboard", "Analytics"].includes(active) ? (
            <>
              <div className="bt-grid-4">
                {(id === "manifest"
                  ? [
                      ["Revenue", "$16K", "6.5%", "$15K"],
                      ["Orders", "26", "13%", "23"],
                      ["Avg order value", "$631.79", "5.8%", "$670.46"],
                      ["Units sold", "109", "2.8%", "106"],
                    ]
                  : [
                      ["Revenue", "$20K", "63.7%", "$12K"],
                      ["Orders", "33", "120%", "15"],
                      ["Avg order value", "$598.81", "25.6%", "$804.59"],
                      ["Units sold", "132", "59%", "83"],
                    ]
                ).map(([title, value, change, previous], i) => (
                  <Card key={title}>
                    <CardContent>
                      <div className="bt-stat-top">
                        <span className="bt-stat-title">{title}</span>
                        <MoreHorizontal size={15} />
                      </div>
                      <div className="bt-stat-line">
                        <strong className="bt-stat-value">{value}</strong>
                        <Badge variant={i === 2 ? "destructive-light" : "success-light"}>
                          {i === 2 ? "↓" : "↑"} {change}
                        </Badge>
                      </div>
                      <div className="bt-stat-foot">
                        Vs previous period: <strong>{previous}</strong>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <div className="bt-grid-wide">
                <Panel
                  title="Inventory velocity"
                  description="Units sold per category"
                  action={<Badge variant="outline">↗ 59.0%</Badge>}
                >
                  <Bars
                    large
                    values={id === "manifest" ? [50, 58, 87, 62, 62, 66, 66] : undefined}
                    labels={[
                      "Accessories",
                      "Activewear",
                      "Apparel",
                      "Bags",
                      "Denim",
                      "Footwear",
                      "Outerwear",
                    ]}
                  />
                </Panel>
                <Panel
                  title="Top categories"
                  description="By revenue"
                  action={
                    <Button variant="outline" size="sm" onClick={() => setActive("Categories")}>
                      View all
                    </Button>
                  }
                >
                  {(id === "manifest"
                    ? [
                        ["Outerwear", "$3.6K", "16 units", jacket],
                        ["Bags", "$2.8K", "15 units", bag],
                        ["Footwear", "$2.8K", "16 units", shoes],
                        ["Denim", "$2.4K", "15 units", jacket],
                        ["Apparel", "$1.6K", "21 units", shirt],
                        ["Activewear", "$1.4K", "14 units", shirt],
                        ["Accessories", "$432", "12 units", headphones],
                      ]
                    : [
                        ["Bags", "$3.9K", "21 units", bag],
                        ["Outerwear", "$3.8K", "17 units", jacket],
                        ["Footwear", "$3.2K", "19 units", shoes],
                        ["Denim", "$3.0K", "18 units", jacket],
                        ["Activewear", "$2.1K", "22 units", shirt],
                        ["Apparel", "$1.7K", "23 units", shirt],
                        ["Accessories", "$432", "12 units", headphones],
                      ]
                  ).map(([name, revenue, count, img], i) => (
                    <button
                      type="button"
                      className="bt-row w-full text-left"
                      key={name}
                      onClick={() => {
                        setActive("Products");
                        setQuery(name);
                      }}
                    >
                      <span className="bt-product-name">
                        <img src={img} alt="" className="bt-product-image" />
                        <span>
                          {name}
                          <small>
                            {revenue} · {count}
                          </small>
                        </span>
                      </span>
                      <Badge
                        variant={
                          (id === "manifest" ? [1, 3, 5, 6].includes(i) : i === 6)
                            ? "destructive-light"
                            : "success-light"
                        }
                      >
                        {
                          (id === "manifest"
                            ? [
                                "↗ 38.6%",
                                "↘ 11.8%",
                                "↗ 43.4%",
                                "↘ 28.8%",
                                "↗ 162.5%",
                                "↘ 21.5%",
                                "↘ 31.3%",
                              ]
                            : [
                                "↗ 90.9%",
                                "↗ 55.8%",
                                "↗ 70.7%",
                                "↗ 20.6%",
                                "↗ 119.1%",
                                "↗ 141.1%",
                                "↘ 27.3%",
                              ])[i]
                        }
                      </Badge>
                    </button>
                  ))}
                </Panel>
              </div>
              <Panel title="Inventory stocks" description="Across every location">
                {stockTable}
              </Panel>
            </>
          ) : active === "Inventory" ? (
            <Panel
              title="Inventory stocks"
              description={`${products.length} products across your store`}
            >
              {stockTable}
            </Panel>
          ) : active === "Orders" ? (
            <Panel title="All orders" description="Track payment and fulfillment">
              <Input
                ref={orderSearchInput}
                aria-label="Search orders"
                placeholder="Search orders..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <DataTable
                query={query}
                columns={orderHeaders}
                rows={orders}
                rowsForExport={tableRowsForExport}
                getRowActionRef={([number]) =>
                  number === viewedOrderNumber ? orderOpener : undefined
                }
                onRow={(i) => {
                  setViewedOrderNumber(orders[i][0]);
                  setOrderRecordOpen(true);
                }}
              />
            </Panel>
          ) : active === "Customers" ? (
            <Panel title="Customers" description="People who shop with your store">
              <DataTable
                columns={customerHeaders}
                rows={customers}
                rowsForExport={tableRowsForExport}
                onRow={(i) => toast(customers[i][0] + " · " + customers[i][1])}
              />
            </Panel>
          ) : active === "Categories" ? (
            <Panel title="Product categories" description="Browse your catalog by collection">
              <div className="bt-grid-4">
                {["Bags", "Outerwear", "Footwear", "Accessories"].map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setActive("Products");
                      setQuery(name);
                    }}
                  >
                    <img
                      src={[bag, jacket, shoes, headphones][i]}
                      alt={name}
                      style={{
                        width: "100%",
                        height: 190,
                        objectFit: "cover",
                        borderRadius: "var(--radius)",
                      }}
                    />
                    <p className="mt-3">{name}</p>
                  </button>
                ))}
              </div>
            </Panel>
          ) : active === "Promotions" ? (
            <Panel title="Promotions" description="Discounts available to your customers">
              <DataTable
                columns={["Code", "Discount", "Used", "Status"]}
                rows={["SUMMER20", "WELCOME10", "FREESHIP"].map((x, i) => [
                  x,
                  ["20%", "10%", "Free shipping"][i],
                  String([82, 145, 39][i]),
                  "Active",
                ])}
                onRow={(i) =>
                  toast.success(
                    ["SUMMER20", "WELCOME10", "FREESHIP"][i] + " · Active store promotion",
                  )
                }
              />
            </Panel>
          ) : (
            <Panel title="Customer reviews" description="Feedback from verified purchasers">
              <DataTable
                onReset={() => {
                  setQuery("");
                  setFilter("All products");
                }}
                columns={["Product", "Customer", "Rating", "Review"]}
                rows={[
                  [
                    "Canvas Weekender",
                    "Maya Thompson",
                    "5 / 5",
                    "Beautiful quality and perfect for a weekend trip.",
                  ],
                  [
                    "Running Shoes",
                    "Lucas Chen",
                    "4 / 5",
                    "Very comfortable. Sizing runs a little small.",
                  ],
                ]}
                onRow={() => toast.success("Review marked as read")}
              />
            </Panel>
          )}
        </>
      )}
      {viewedOrder && (
        <Dialog open={orderRecordOpen && active === "Orders"} onOpenChange={setOrderRecordOpen}>
          <DialogContent
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              requestAnimationFrame(() => {
                (orderOpener.current ?? orderSearchInput.current)?.focus();
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>Order {viewedOrderNumber}</DialogTitle>
            </DialogHeader>
            <dl className="grid gap-2">
              {orderHeaders.slice(1).map((label, index) => (
                <div className="flex items-baseline justify-between gap-4" key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 text-right wrap-anywhere">{viewedOrder[index + 1]}</dd>
                </div>
              ))}
            </dl>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOrderRecordOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const status = viewedOrder[4] === "Fulfilled" ? "Unfulfilled" : "Fulfilled";
                  setOrders((current) =>
                    current.map((row) =>
                      row[0] === viewedOrderNumber ? [...row.slice(0, 4), status] : row,
                    ),
                  );
                  setOrderRecordOpen(false);
                  toast.success("Order fulfillment updated");
                }}
              >
                {viewedOrder[4] === "Fulfilled" ? "Mark unfulfilled" : "Mark fulfilled"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      <RecordDialog
        title={
          active === "Orders"
            ? "New order"
            : active === "Customers"
              ? "Add customer"
              : "New product"
        }
        open={create && !routing.section}
        onOpenChange={setCreate}
        fields={
          active === "Customers"
            ? [
                { name: "name", label: "Customer name" },
                { name: "email", label: "Email address", type: "email" },
              ]
            : active === "Orders"
              ? [
                  { name: "name", label: "Customer name" },
                  { name: "price", label: "Order total", type: "number" },
                ]
              : [
                  { name: "name", label: "Product name" },
                  { name: "category", label: "Category", value: "Accessories" },
                  { name: "price", label: "Price", type: "number" },
                  { name: "stock", label: "Stock quantity", type: "number" },
                ]
        }
        onSave={(v) => {
          if (active === "Customers") setCustomers((x) => [...x, [v.name, v.email, "0", "$0"]]);
          else if (active === "Orders")
            setOrders((x) => [
              [`#MF-${1039 + x.length}`, v.name, `$${v.price}`, "Pending", "Unfulfilled"],
              ...x,
            ]);
          else {
            setProducts((x) => [
              {
                name: v.name,
                sku: `NEW-${x.length + 1}`,
                category: v.category,
                price: Number(v.price),
                stock: Number(v.stock),
                image: bag,
              },
              ...x,
            ]);
            setActive("Products");
            setFilter("All products");
            setQuery("");
          }
          toast.success("Record created");
        }}
      />
      <Dialog open={!!detail && !routing.section} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{detail?.name}</DialogTitle>
            <DialogDescription>
              {detail?.sku} · {detail?.category}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <>
              <img
                src={detail.image}
                alt={detail.name}
                style={{
                  height: 180,
                  width: "100%",
                  objectFit: "cover",
                  borderRadius: "var(--radius)",
                }}
              />
              <p>
                ${detail.price} · {detail.stock} in stock
              </p>
              <Button
                onClick={() => {
                  if (id === "manifest") {
                    const operationId = `dashboard-restock:${crypto.randomUUID()}`;
                    try {
                      const next = restockManifestProduct(
                        manifestStore,
                        detail.sku,
                        10,
                        operationId,
                      );
                      setManifestStore((current) =>
                        restockManifestProduct(current, detail.sku, 10, operationId),
                      );
                      setDetail(manifestInventoryProducts(next.book, [detail])[0]);
                    } catch (error) {
                      toast.error(
                        error instanceof Error ? error.message : "Could not restock this product.",
                      );
                      return;
                    }
                  } else {
                    setProducts((x) =>
                      x.map((p) => (p.sku === detail.sku ? { ...p, stock: p.stock + 10 } : p)),
                    );
                    setDetail({ ...detail, stock: detail.stock + 10 });
                  }
                  toast.success("10 units added to inventory");
                }}
              >
                Restock 10 units
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Shell>
  );
  return (
    <MotionPolicyProvider value={account.preferences.reduceAnimations}>
      {shell}
    </MotionPolicyProvider>
  );
}
