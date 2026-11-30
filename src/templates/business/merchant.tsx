import {
  lazy,
  Suspense,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  createCategoryForecast,
  forecastMetrics,
  type ForecastState,
} from "@/blocks/data/grid-advanced-category-forecast-model";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { MerchantNavigation } from "./merchant-navigation";
import { MerchantForecastReview } from "./merchant-forecast-review";
import { MerchantToolbarProvider } from "./merchant-toolbar-action";
import { MerchantToolbar } from "./merchant-toolbar";
import { useMerchantRoute } from "./merchant-route";
import { MerchantOverview } from "./merchant-overview";
import { MerchantInventory } from "./merchant-inventory";
import { MerchantAuth, type MerchantEntry } from "./merchant-auth";
import {
  createMerchantInventoryBook,
  merchantAsOf,
  type MerchantInventoryBook,
} from "./merchant-inventory-model";
import {
  createMerchantReorderDraft,
  createMerchantOrderTransaction,
  createMerchantOrders,
  syncMerchantOrderInbound,
} from "./merchant-buying-model";
import { initialMerchantProfile, readMerchantPreferences } from "./merchant-settings-model";
import { useMerchantSettingsModel } from "./merchant-settings-state";
import "./merchant.css";

const MerchantBuying = lazy(() =>
  import("./merchant-buying").then((module) => ({ default: module.MerchantBuying })),
);
const MerchantNewOrder = lazy(() =>
  import("./merchant-buying").then((module) => ({ default: module.MerchantNewOrder })),
);
const MerchantSettings = lazy(() =>
  import("./merchant-settings").then((module) => ({ default: module.MerchantSettings })),
);
const Forecast = lazy(() => import("@/blocks/data/grid-advanced-category-forecast"));
const MerchantSalesMargin = lazy(() =>
  import("./merchant-sales-margin").then((module) => ({ default: module.MerchantSalesMargin })),
);
const MerchantStores = lazy(() =>
  import("./merchant-stores").then((module) => ({ default: module.MerchantStores })),
);
const Assortment = lazy(() =>
  import("./merchant-assortment").then((module) => ({ default: module.MerchantAssortment })),
);
const Promo = lazy(() =>
  import("./merchant-promo").then((module) => ({ default: module.MerchantPromo })),
);

const chains = ["Bricklane", "Linden Market", "Wickfield"];
function createWorkspace() {
  const book = createMerchantInventoryBook();
  const orders = createMerchantOrders(book);
  return { book: syncMerchantOrderInbound(book, orders), orders };
}
type Workspace = ReturnType<typeof createWorkspace>;

export default function Merchant() {
  const route = useMerchantRoute();
  const path = route.isIndex ? readMerchantPreferences().landingPage : route.path;
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scroll.current?.scrollTo(0, 0);
  }, [path]);
  const [chain, setChain] = useState(chains[0]);
  const [availableChains, setAvailableChains] = useState(chains);
  const settings = useMerchantSettingsModel(chain);
  const [workspaces, setWorkspaces] = useState<Record<string, Workspace>>(() => ({
    [chains[0]]: createWorkspace(),
  }));
  const [plans, setPlans] = useState<Record<string, ForecastState>>({});
  const [submittedPlans, setSubmittedPlans] = useState<Record<string, ForecastState>>({});
  const [initialPlan] = useState(() => {
    const plan = createCategoryForecast();
    return {
      ...plan,
      lines: plan.lines.map((line) => ({
        ...line,
        monthlyOverrideCents: Object.fromEntries(
          forecastMetrics([line], plan.growthBasisPoints)
            .months.slice(0, 9)
            .map((month, index) => [index, month.forecastCents]),
        ),
      })),
    };
  });
  const plan = Object.hasOwn(plans, chain) ? plans[chain] : initialPlan;
  const savePlan = useCallback(
    (next: ForecastState) =>
      setPlans((current) => (current[chain] === next ? current : { ...current, [chain]: next })),
    [chain],
  );
  const [profile, setProfile] = useState(initialMerchantProfile);
  const [sidebarOpen, setSidebar] = useState(() => {
    try {
      return localStorage.getItem("bricklane-merchant-sidebar") !== "collapsed";
    } catch {
      return true;
    }
  });
  function setSidebarOpen(open: boolean) {
    setSidebar(open);
    try {
      localStorage.setItem("bricklane-merchant-sidebar", open ? "expanded" : "collapsed");
    } catch {
      // Keep the sidebar usable when browser storage is unavailable.
    }
  }
  const [newOrder, setNewOrder] = useState<boolean | null>(null);
  const { book, orders } = workspaces[chain];
  const commit: Dispatch<SetStateAction<Workspace>> = (update) =>
    setWorkspaces((current) => ({
      ...current,
      [chain]: typeof update === "function" ? update(current[chain]) : update,
    }));
  const changeBook: Dispatch<SetStateAction<MerchantInventoryBook>> = (update) =>
    commit((current) => ({
      ...current,
      book: typeof update === "function" ? update(current.book) : update,
    }));
  const changeOrders: Dispatch<SetStateAction<typeof orders>> = (update) =>
    commit((current) => {
      const next = typeof update === "function" ? update(current.orders) : update;
      return { orders: next, book: syncMerchantOrderInbound(current.book, next, current.orders) };
    });
  function submitMix(requested: { skuId: string; units: number }[]) {
    const requestId = crypto.randomUUID();
    function submit(current: Workspace) {
      const lines = requested.map(({ skuId, units }) => {
        const sku = current.book.skus.find((item) => item.id === skuId);
        if (!sku) throw new Error("A selected SKU is no longer in this chain.");
        return { skuId, units, unitCostCents: sku.unitCostCents };
      });
      return createMerchantOrderTransaction(current, {
        id: requestId,
        createdAt: merchantAsOf,
        status: "ordered",
        draft: {
          supplierId: "split",
          description: "Assortment mix replenishment",
          buyerId: current.book.buyers[0].id,
          deliveryTo: "Central DC",
          sendOn: merchantAsOf,
          leadDays: 14,
          lines,
          notes: "",
        },
      });
    }
    const current = workspaces[chain];
    try {
      const next = submit(current);
      commit((latest) => (latest === current ? next : submit(latest)));
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Check the selected quantities.";
    }
  }
  function selectChain(name: string) {
    setWorkspaces((current) =>
      Object.hasOwn(current, name) ? current : { ...current, [name]: createWorkspace() },
    );
    setChain(name);
    location.hash = route.href("/home");
  }
  function enterWorkspace({ email, chainName }: MerchantEntry) {
    if (chainName) {
      const name = chainName.trim();
      if (availableChains.some((item) => item.toLowerCase() === name.toLowerCase()))
        throw new Error("That retail chain already exists. Choose another name.");
      const workspace = createWorkspace();
      setAvailableChains((current) => [...current, name]);
      setWorkspaces((current) => ({ ...current, [name]: workspace }));
      setChain(name);
    }
    if (email) setProfile((current) => ({ ...current, email }));
    location.hash = route.href(readMerchantPreferences().landingPage);
  }
  function signOut() {
    setNewOrder(null);
    location.hash = route.href("/auth");
    location.reload();
  }
  function page() {
    if (path.startsWith("/buying/"))
      return (
        <MerchantBuying
          path={path}
          book={book}
          onChange={changeBook}
          orders={orders}
          onOrdersChange={changeOrders}
          onCommit={commit}
        />
      );
    if (path.startsWith("/settings/"))
      return (
        <MerchantSettings
          settings={settings}
          path={path}
          href={route.href}
          book={book}
          profile={profile}
          onProfileChange={setProfile}
          sidebarOpen={sidebarOpen}
          onSidebarChange={setSidebarOpen}
        />
      );
    if (path.startsWith("/assortment/"))
      return (
        <Assortment
          path={path}
          book={book}
          query={route.query}
          href={route.href}
          onChange={changeBook}
          onSubmitOrders={submitMix}
        />
      );
    switch (path) {
      case "/home":
        return (
          <>
            <MerchantOverview book={book} href={route.href} />
            <MerchantInventory
              book={book}
              onChange={changeBook}
              onDraftPo={(sku, units, nextBook) => {
                const nextOrders = createMerchantReorderDraft(
                  nextBook,
                  orders,
                  sku,
                  units,
                  merchantAsOf,
                );
                commit({ book: nextBook, orders: nextOrders });
              }}
            />
          </>
        );
      case "/plan/forecast":
        return (
          <>
            <MerchantForecastReview
              plan={plan}
              submitted={Object.hasOwn(submittedPlans, chain) && submittedPlans[chain] === plan}
              onSubmit={() =>
                setSubmittedPlans((current) => ({
                  ...current,
                  [chain]: plan,
                }))
              }
            />
            <Forecast
              tradingPlan={plan}
              onPlanChange={savePlan}
              initialLineId={route.query.get("line") ?? undefined}
              key={JSON.stringify([chain, route.query.get("line")])}
            />
          </>
        );
      case "/plan/sales-margin":
        return <MerchantSalesMargin key={chain} />;
      case "/stores/performance":
      case "/stores/pnl":
        return <MerchantStores key={chain + path} path={path} chain={chain} />;
      case "/promo":
        return <Promo />;
      default:
        return (
          <div>
            <h1>Page not found</h1>
            <a href={route.href("/home")}>Return to Home</a>
          </div>
        );
    }
  }
  if (route.isAuth)
    return <MerchantAuth email={profile.email} href={route.href} onContinue={enterWorkspace} />;
  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen} className="merchant-shell">
      <MerchantNavigation
        key={chain}
        path={path}
        href={route.href}
        profileName={profile.name}
        chain={chain}
        chains={availableChains}
        selectChain={selectChain}
        onSignOut={signOut}
      />
      <MerchantToolbarProvider>
        <div className="merchant-main">
          <MerchantToolbar
            path={path}
            href={route.href}
            book={book}
            onChange={changeBook}
            newOrder={() => setNewOrder(true)}
          />
          <div className="merchant-scroll" ref={scroll}>
            <div className="merchant-content">
              <Suspense fallback={<Skeleton className="h-72 w-full" />}>{page()}</Suspense>
            </div>
          </div>
        </div>
      </MerchantToolbarProvider>
      {newOrder !== null && (
        <Suspense fallback={null}>
          <MerchantNewOrder
            open={newOrder}
            onOpenChange={setNewOrder}
            book={book}
            orders={orders}
            onOrdersChange={changeOrders}
            onCommit={commit}
          />
        </Suspense>
      )}
    </SidebarProvider>
  );
}
