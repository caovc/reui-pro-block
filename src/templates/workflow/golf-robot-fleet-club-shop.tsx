import { useRef, useState, type ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowRightFromLine,
  Banknote,
  CalendarClock,
  CalendarPlus,
  Clock3,
  Ellipsis,
  Package,
  Plus,
  TrendingUp,
} from "lucide-react";
import { Bar, Cell, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/reui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MiniTrend } from "@/blocks/data/sparkline-primitives";
import { golfTime } from "./golf-robot-fleet-model";
import { golfNowMinute } from "./golf-robot-fleet-seed";
import { GolfFeedback, GolfBeaconButton } from "./golf-robot-fleet-context";
import { GolfClubCard, GolfClubAvatar } from "./golf-robot-fleet-club-ui";
import type { GolfClubPageProps } from "./golf-robot-fleet-club";
import {
  GolfShopDialog,
  ShopChoice,
  type GolfShopDialogState,
} from "./golf-robot-fleet-club-shop-dialog";
import {
  shopMoney,
  golfShopPriorHourly,
  readGolfClubShop,
  readGolfShopSummary,
  golfShopCategories,
  golfShopSaleTotal,
  golfShopEquipment,
  golfShopCoaches,
  golfShopToday,
  golfShopNextDay,
  checkInGolfShopRental,
  changeGolfShopLesson,
  refundGolfShopSale,
  removeGolfShopProduct,
  type GolfShopSale,
  type GolfShopProduct,
} from "./golf-robot-fleet-club-shop-model";
import "./golf-robot-fleet-club.css";
import "./golf-robot-fleet-club-shop.css";

type OpenDialog = (state: GolfShopDialogState, opener: HTMLElement) => void;
type Apply = (work: () => GolfClubPageProps["book"], notice: string) => boolean;
function ShopSection({
  title,
  children,
  actions,
  footer,
  className = "",
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`golf-shop-section ${className}`} aria-label={title}>
      <header className="golf-club-list-header">
        <h2>{title}</h2>
        {actions}
      </header>
      {children}
      {footer && <footer className="golf-shop-footer">{footer}</footer>}
    </section>
  );
}
function MoneyTrend({
  label,
  value,
  values,
  note,
}: {
  label: string;
  value: ReactNode;
  values?: number[];
  note?: ReactNode;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value}
        {values && (
          <MiniTrend values={values} label={`${label} trend`} height={32} bars color="#91a396" />
        )}
      </dd>
      {note && <dd className="golf-club-lime">{note}</dd>}
    </div>
  );
}
function ShopHighlights({
  book,
  tab,
  open,
  apply,
}: Pick<GolfClubPageProps, "book"> & { tab: string; open: OpenDialog; apply: Apply }) {
  const shop = readGolfClubShop(book);
  const summary = readGolfShopSummary(book);
  const activeRentals = shop.rentals.filter((rental) => rental.returnedAt === null);
  const lessons = shop.lessons.filter((lesson) => lesson.status !== "Cancelled");
  const today = lessons.filter((lesson) => lesson.date === golfShopToday);
  const future = lessons
    .filter((lesson) => lesson.status === "Booked")
    .sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
  const hours = Array.from({ length: 9 }, (_, index) =>
    shop.sales
      .filter((sale) => sale.status === "Completed" && Math.floor(sale.minute / 60) === index + 7)
      .reduce((sum, sale) => sum + golfShopSaleTotal(sale), 0),
  );
  return (
    <aside className="golf-club-highlights golf-shop-highlights" aria-label="Highlights">
      <GolfClubCard label={tab}>
        <div className="golf-club-card-heading">
          <h2>{tab}</h2>
        </div>
        <dl className="golf-club-metrics">
          {tab === "Today" ? (
            <>
              <MoneyTrend
                label="Sales today"
                value={shopMoney(summary.totalCents)}
                values={hours}
                note="Shared pro shop ledger"
              />
              <MoneyTrend
                label="Sales rung up"
                value={summary.sales}
                note={`${shop.sales.filter((sale) => sale.status === "Completed" && sale.minute > golfNowMinute - 60).length} in the last hour`}
              />
              <MoneyTrend
                label="Average sale"
                value={shopMoney(summary.averageCents)}
                values={hours.map(
                  (amount, index) =>
                    amount /
                    Math.max(
                      1,
                      shop.sales.filter((sale) => Math.floor(sale.minute / 60) === index + 7)
                        .length,
                    ),
                )}
              />
              <MoneyTrend
                label="On house accounts"
                value={shopMoney(summary.houseCents)}
                note={`${summary.totalCents ? Math.round((summary.houseCents / summary.totalCents) * 100) : 0}% of takings`}
              />
              <MoneyTrend
                label="Items low"
                value={
                  <>
                    {summary.low.length}
                    <small>of {shop.products.length}</small>
                  </>
                }
                note={`${summary.soldOut} items sold out`}
              />
            </>
          ) : tab === "Stock" ? (
            <>
              <MoneyTrend
                label="Lines on the shelves"
                value={shop.products.length}
                note={`From ${new Set(shop.products.map((product) => product.supplier)).size} suppliers`}
              />
              <MoneyTrend label="Units on hand" value={summary.units} note="Across 5 shelves" />
              <MoneyTrend
                label="Retail value"
                value={shopMoney(summary.retailCents)}
                note="At shelf prices"
              />
              <MoneyTrend
                label="Low or sold out"
                value={
                  <>
                    {summary.low.length}
                    <small>of {shop.products.length}</small>
                  </>
                }
                note={`${summary.soldOut} sold out`}
              />
            </>
          ) : tab === "Rentals" ? (
            [0, 1, 2, 3].map((group) => {
              const equipment = golfShopEquipment.filter((row) => row.groupIndex === group);
              const out = activeRentals.filter((rental) =>
                equipment.some((row) => row.id === rental.equipmentId),
              );
              return (
                <MoneyTrend
                  key={group}
                  label={`${equipment[0].plural} out`}
                  value={
                    <>
                      {out.length}
                      <small>of {equipment.length}</small>
                    </>
                  }
                  note={`${equipment.length - out.length} in the shop`}
                />
              );
            })
          ) : (
            <>
              <MoneyTrend
                label="Lessons today"
                value={
                  <>
                    {today.length}
                    <small>of 27</small>
                  </>
                }
                note={`${today.filter((lesson) => lesson.status === "Completed").length} taught, ${today.filter((lesson) => lesson.status === "Booked").length} to come`}
              />
              <MoneyTrend
                label="Charged so far"
                value={shopMoney(
                  shop.sales
                    .filter((sale) => sale.status === "Completed")
                    .reduce(
                      (sum, sale) =>
                        sum +
                        sale.items
                          .filter((line) => line.category === "Lessons")
                          .reduce((value, line) => value + line.quantity * line.unitPriceCents, 0),
                      0,
                    ),
                )}
                note="On shared house accounts"
              />
              <MoneyTrend
                label="Open hours left today"
                value={golfShopCoaches.reduce(
                  (sum, coach) =>
                    sum +
                    Array.from({ length: 9 }, (_, index) => (index + 8) * 60).filter(
                      (minute) =>
                        minute >= golfNowMinute &&
                        !today.some(
                          (lesson) => lesson.coachId === coach.id && lesson.minute === minute,
                        ),
                    ).length,
                  0,
                )}
                note="Choose an open hour to book"
              />
              <MoneyTrend
                label="Booked tomorrow"
                value={
                  <>
                    {lessons.filter((lesson) => lesson.date === golfShopNextDay).length}
                    <small>of 27</small>
                  </>
                }
              />
            </>
          )}
        </dl>
      </GolfClubCard>
      <GolfClubCard
        label={
          tab === "Today"
            ? "Low stock"
            : tab === "Stock"
              ? "To reorder"
              : tab === "Rentals"
                ? "Due back"
                : "Coming up"
        }
      >
        <div className="golf-club-card-heading">
          <h2>
            {tab === "Today"
              ? "Low stock"
              : tab === "Stock"
                ? "To reorder"
                : tab === "Rentals"
                  ? "Due back"
                  : "Coming up"}
          </h2>
          <small>
            {tab === "Today" || tab === "Stock"
              ? `${summary.low.length} to reorder`
              : tab === "Rentals"
                ? `${activeRentals.length} out`
                : "Today and tomorrow"}
          </small>
        </div>
        <ul
          className="golf-club-next-list"
          tabIndex={tab === "Today" ? 0 : undefined}
          aria-label={tab === "Today" ? "Low stock items" : undefined}
        >
          {tab === "Today" || tab === "Stock"
            ? summary.low.map((product) => (
                <li key={product.id}>
                  <span className="golf-shop-icon">
                    <Package />
                  </span>
                  <div>
                    <strong>{product.name}</strong>
                    <small>
                      {product.onHand} on hand, reorder at {product.reorderAt}
                    </small>
                  </div>
                  {tab === "Stock" ? (
                    <Button
                      variant="secondary"
                      size="xs"
                      aria-label={`Receive ${product.name}`}
                      onClick={(event) => open({ kind: "receive", product }, event.currentTarget)}
                    >
                      Receive
                    </Button>
                  ) : (
                    <Badge variant={product.onHand ? "warning-light" : "destructive-light"}>
                      {product.onHand ? "Low" : "Out"}
                    </Badge>
                  )}
                </li>
              ))
            : tab === "Rentals"
              ? [...activeRentals]
                  .sort((a, b) => a.due - b.due)
                  .map((rental) => (
                    <li key={rental.id}>
                      <span className="golf-shop-icon">
                        <ArrowDownToLine />
                      </span>
                      <div>
                        <strong>{rental.customer}</strong>
                        <small>
                          {golfTime(rental.due)},{" "}
                          {
                            golfShopEquipment.find(
                              (equipment) => equipment.id === rental.equipmentId,
                            )?.label
                          }
                          {rental.due < golfNowMinute
                            ? `, ${golfNowMinute - rental.due} min late`
                            : ""}
                        </small>
                      </div>
                      <Button
                        size="xs"
                        variant="secondary"
                        aria-label={`Check in ${golfShopEquipment.find((equipment) => equipment.id === rental.equipmentId)?.label} from ${rental.customer}`}
                        onClick={() =>
                          apply(() => checkInGolfShopRental(book, rental.id), "Rental checked in")
                        }
                      >
                        Check in
                      </Button>
                    </li>
                  ))
              : future.map((lesson) => (
                  <li key={lesson.id}>
                    <GolfClubAvatar name={lesson.customer} />
                    <div>
                      <strong>{lesson.customer}</strong>
                      <small>
                        {lesson.date === golfShopToday ? "" : "Tomorrow, "}
                        {lesson.topic} with{" "}
                        {
                          golfShopCoaches
                            .find((coach) => coach.id === lesson.coachId)
                            ?.name.split(" ")[0]
                        }
                      </small>
                    </div>
                    <span>
                      {lesson.date === golfShopToday && lesson.minute <= golfNowMinute
                        ? "Now"
                        : golfTime(lesson.minute)}
                    </span>
                  </li>
                ))}
        </ul>
        {(tab === "Today" || tab === "Stock") && !summary.low.length && (
          <p className="golf-club-muted">Every shelf is above its reorder level.</p>
        )}
      </GolfClubCard>
      <GolfBeaconButton />
    </aside>
  );
}
function SalesChart({ book }: Pick<GolfClubPageProps, "book">) {
  const shop = readGolfClubShop(book);
  const summary = readGolfShopSummary(book);
  const [selected, setSelected] = useState<number | null>(null);
  const data = Array.from({ length: 11 }, (_, index) => {
    const hour = index + 7;
    const sales = shop.sales.filter(
      (sale) => sale.status === "Completed" && Math.floor(sale.minute / 60) === hour,
    );
    const amount = sales.reduce((sum, sale) => sum + golfShopSaleTotal(sale), 0);
    return {
      hour,
      label: `${hour % 12 || 12}${hour < 12 ? "a" : "p"}`,
      amount,
      count: sales.length,
      prior: golfShopPriorHourly[index],
    };
  });
  const largest = Math.max(1, ...data.map((row) => Math.max(row.amount, row.prior)));
  const busiest = [...data].sort((a, b) => b.amount - a.amount)[0];
  const chosen = selected === null ? null : data[selected];
  return (
    <ShopSection
      title="Sales by hour"
      actions={
        <span className="golf-shop-chart-key">
          ● Today <b>● This hour</b> ○ Last week
        </span>
      }
      footer={
        chosen ? (
          <span role="status">
            {golfTime(chosen.hour * 60)} · {shopMoney(chosen.amount)} from {chosen.count} sales ·
            last week {shopMoney(chosen.prior)}
          </span>
        ) : (
          <span>Sales update with every checkout · Card and house account payments</span>
        )
      }
    >
      <div className="golf-shop-chart-stats">
        <span>
          <Banknote />
          <strong>{shopMoney(summary.totalCents)}</strong> so far today
        </span>
        <span>
          <TrendingUp />
          <strong>{shopMoney(busiest.amount)}</strong> busiest, {golfTime(busiest.hour * 60)}
        </span>
        <span>
          <Clock3 />
          <strong>
            {shopMoney(data.slice(0, 9).reduce((sum, row) => sum + row.prior, 0))}
          </strong>{" "}
          last week by {golfTime(golfNowMinute)}
        </span>
        <span>
          <CalendarClock />
          <strong>{shopMoney(data.reduce((sum, row) => sum + row.prior, 0))}</strong> last week, all
          day
        </span>
      </div>
      <div className="golf-shop-hour-chart">
        <ChartContainer
          config={{
            amount: { label: "Today", color: "#91a396" },
            prior: { label: "Last week", color: "#91a396" },
          }}
        >
          <ComposedChart
            data={data}
            margin={{ top: 12, bottom: 2, left: 8, right: 8 }}
            barSize={12}
          >
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#91a396" }}
            />
            <YAxis hide domain={[0, largest * 1.12]} />
            <Bar
              dataKey="amount"
              radius={10}
              isAnimationActive={false}
              background={{ fill: "#ffffff05", radius: 10 }}
            >
              {data.map((row) => (
                <Cell
                  key={row.hour}
                  fill={row.hour === 15 ? "#c8f542" : "#91a396"}
                  fillOpacity={row.hour === 15 ? 1 : 0.55}
                />
              ))}
            </Bar>
            <Line
              dataKey="prior"
              stroke="none"
              dot={{ r: 4, stroke: "#91a396", fill: "transparent", strokeWidth: 1 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ChartContainer>
        <div className="golf-shop-hour-buttons">
          {data.map((row, index) => (
            <Tooltip key={row.hour}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={`${golfTime(row.hour * 60)}: ${shopMoney(row.amount)} from ${row.count} sales, last week ${shopMoney(row.prior)}`}
                  aria-pressed={selected === index}
                  onFocus={() => setSelected(index)}
                  onClick={() => setSelected(index)}
                >
                  <span className="sr-only">{row.label}</span>
                  <span>{shopMoney(row.amount || row.prior)}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {shopMoney(row.amount)} today · {row.count} sales
                <br />
                {shopMoney(row.prior)} last week
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </ShopSection>
  );
}
function SaleActions({
  sale,
  onRefund,
}: {
  sale: GolfShopSale;
  onRefund: (sale: GolfShopSale, opener: HTMLElement) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={ref}
          variant="ghost"
          size="icon-xs"
          aria-label={`Actions for sale #${sale.number}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="golf-popup">
        <DropdownMenuItem
          onSelect={() => {
            const body = `Juniper Dunes Pro Shop\nSale #${sale.number}\n${sale.customer}\n${sale.payment}\n\n${sale.items.map((line) => `${line.quantity} x ${line.name} ${shopMoney(line.quantity * line.unitPriceCents)}`).join("\n")}\nTotal ${shopMoney(golfShopSaleTotal(sale))}\n${sale.status}`;
            const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `juniper-sale-${sale.number}.txt`;
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          Download receipt
        </DropdownMenuItem>
        {sale.status !== "Refunded" &&
          sale.items.every((line) => !["Lessons", "Rentals"].includes(line.category)) && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => {
                if (ref.current) onRefund(sale, ref.current);
              }}
            >
              Refund sale
            </DropdownMenuItem>
          )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
function TodayView({
  book,
  open,
  onRefund,
}: Pick<GolfClubPageProps, "book"> & {
  open: OpenDialog;
  onRefund: (sale: GolfShopSale, opener: HTMLElement) => void;
}) {
  const shop = readGolfClubShop(book);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(shop.sales.at(-1)?.id ?? "");
  const detailRef = useRef<HTMLElement>(null);
  const sales = [...shop.sales]
    .reverse()
    .filter(
      (sale) =>
        filter === "All" ||
        (filter === "Refunded"
          ? sale.status === "Refunded"
          : sale.status !== "Refunded" && sale.payment === filter),
    );
  const sale = shop.sales.find((row) => row.id === selected) ?? sales[0];
  const categories = ["Lessons", "Clubs", "Rentals", "Accessories", "Balls", "Apparel", "Gloves"]
    .map((category) => {
      const lines = shop.sales
        .filter((row) => row.status === "Completed")
        .flatMap((row) => row.items)
        .filter((line) => line.category === category);
      return {
        category,
        quantity: lines.reduce((sum, line) => sum + line.quantity, 0),
        amount: lines.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0),
      };
    })
    .sort((a, b) => b.amount - a.amount);
  const max = Math.max(1, ...categories.map((row) => row.amount));
  const total = categories.reduce((sum, row) => sum + row.amount, 0);
  return (
    <GolfClubCard className="golf-shop-main-card" label="Shop sales">
      <div className="golf-shop-main-scroll">
        <SalesChart book={book} />
        <ShopSection
          title="By category"
          actions={
            <small>{shop.sales.filter((row) => row.status === "Completed").length} sales</small>
          }
          footer={
            <span>
              Shelves{" "}
              <strong>
                {shopMoney(
                  categories
                    .filter((row) => !["Rentals", "Lessons"].includes(row.category))
                    .reduce((sum, row) => sum + row.amount, 0),
                )}
              </strong>{" "}
              · Rentals and lessons{" "}
              <strong>
                {shopMoney(
                  categories
                    .filter((row) => ["Rentals", "Lessons"].includes(row.category))
                    .reduce((sum, row) => sum + row.amount, 0),
                )}
              </strong>
            </span>
          }
        >
          <ul className="golf-shop-category-list">
            {categories.map((row) => (
              <li key={row.category}>
                <div>
                  <strong>{row.category}</strong>
                  <small>
                    {row.quantity} {row.category === "Lessons" ? "lessons" : "items"}
                  </small>
                  <span>{total ? Math.round((row.amount / total) * 100) : 0}%</span>
                  <b>{shopMoney(row.amount)}</b>
                </div>
                <div className="golf-shop-category-track">
                  <span style={{ width: `${(row.amount / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </ShopSection>
        <ShopSection
          title="Latest sales"
          actions={
            <>
              <div className="golf-shop-desktop-scopes">
                <ShopChoice
                  label="Show sales"
                  value={filter}
                  onChange={setFilter}
                  options={["All", "House account", "Card", "Refunded"]}
                />
              </div>
              <Button
                size="sm"
                className="golf-accent"
                onClick={(event) => open({ kind: "sale" }, event.currentTarget)}
              >
                <Plus />
                New sale
              </Button>
            </>
          }
        >
          <div className="golf-shop-sales-layout">
            <ul className="golf-shop-sales-list">
              <li className="golf-shop-now">Now {golfTime(golfNowMinute)}</li>
              {sales.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    className="golf-shop-sale-row"
                    aria-pressed={sale?.id === row.id}
                    onClick={() => {
                      setSelected(row.id);
                      if (window.innerWidth < 1024)
                        requestAnimationFrame(() =>
                          detailRef.current?.scrollIntoView({
                            block: "nearest",
                            behavior: "smooth",
                          }),
                        );
                    }}
                  >
                    <time>
                      {golfTime(row.minute)}
                      <small>#{row.number}</small>
                    </time>
                    <GolfClubAvatar name={row.customer} color={row.number} />
                    <span>
                      <strong>{row.customer}</strong>
                      <small>
                        {row.items
                          .map(
                            (line) =>
                              `${line.quantity > 1 ? `${line.quantity} × ` : ""}${line.name}`,
                          )
                          .join(", ")}
                      </small>
                    </span>
                    <Badge variant={row.status === "Refunded" ? "destructive-light" : "secondary"}>
                      {row.status === "Refunded" ? "Refunded" : row.payment}
                    </Badge>
                    <b>{shopMoney(golfShopSaleTotal(row))}</b>
                  </button>
                  <SaleActions sale={row} onRefund={onRefund} />
                </li>
              ))}
              {!sales.length && <li className="golf-shop-empty">No sales match this filter.</li>}
            </ul>
            {sale && (
              <section
                ref={detailRef}
                className="golf-shop-sale-detail"
                aria-label={`Sale #${sale.number}`}
              >
                <header>
                  <h3>Sale #{sale.number}</h3>
                  <Badge variant="secondary">
                    {sale.status === "Refunded" ? "Refunded" : sale.payment}
                  </Badge>
                  <SaleActions sale={sale} onRefund={onRefund} />
                </header>
                <div className="golf-shop-customer">
                  <GolfClubAvatar name={sale.customer} />
                  <div>
                    <strong>{sale.customer}</strong>
                    <small>
                      {sale.memberId ? "Member" : "Guest"}, rung up at {golfTime(sale.minute)}
                    </small>
                  </div>
                </div>
                <dl>
                  <div>
                    <dt>Items</dt>
                    <dd>{sale.items.reduce((sum, line) => sum + line.quantity, 0)}</dd>
                  </div>
                  <div>
                    <dt>Total</dt>
                    <dd>{shopMoney(golfShopSaleTotal(sale))}</dd>
                  </div>
                  <div>
                    <dt>Paid by</dt>
                    <dd>{sale.payment}</dd>
                  </div>
                </dl>
                <ul>
                  {sale.items.map((line, index) => (
                    <li key={index}>
                      <div>
                        <strong>
                          {line.quantity > 1 ? `${line.quantity} × ` : ""}
                          {line.name}
                        </strong>
                        <small>{line.category}</small>
                      </div>
                      <b>{shopMoney(line.quantity * line.unitPriceCents)}</b>
                    </li>
                  ))}
                </ul>
                <p>
                  {shopMoney(golfShopSaleTotal(sale))}{" "}
                  {sale.status === "Refunded"
                    ? "refunded"
                    : sale.payment === "Card"
                      ? "on the card"
                      : "on the house account"}
                </p>
              </section>
            )}
          </div>
        </ShopSection>
      </div>
    </GolfClubCard>
  );
}
function StockActions({
  product,
  open,
  remove,
}: {
  product: GolfShopProduct;
  open: OpenDialog;
  remove: (product: GolfShopProduct, opener: HTMLElement) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={ref} variant="ghost" size="icon-xs" aria-label={`Actions for ${product.name}`}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="golf-popup">
        <DropdownMenuItem
          onSelect={() => {
            if (ref.current) open({ kind: "receive", product }, ref.current);
          }}
        >
          Receive stock
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            if (ref.current) open({ kind: "product", product }, ref.current);
          }}
        >
          Edit item
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            if (ref.current) remove(product, ref.current);
          }}
        >
          Remove item
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
function StockView({
  book,
  open,
  remove,
}: Pick<GolfClubPageProps, "book"> & {
  open: OpenDialog;
  remove: (product: GolfShopProduct, opener: HTMLElement) => void;
}) {
  const shop = readGolfClubShop(book);
  const summary = readGolfShopSummary(book);
  const [filter, setFilter] = useState("All");
  return (
    <GolfClubCard className="golf-shop-main-card" label="Shelf stock">
      <ShopSection
        title="Shelves"
        actions={
          <>
            <div className="golf-shop-desktop-scopes">
              <ShopChoice
                label="Show stock"
                value={filter}
                onChange={setFilter}
                options={["All", "Low", "Sold out"]}
              />
            </div>
            <Button
              size="sm"
              className="golf-accent"
              onClick={(event) => open({ kind: "product" }, event.currentTarget)}
            >
              <Plus />
              Add item
            </Button>
          </>
        }
      >
        <div className="golf-shop-stock-columns" aria-hidden>
          <span>Item and supplier</span>
          <span>Price</span>
          <span>Level</span>
          <span>On hand</span>
          <span>Reorder at</span>
          <span />
        </div>
        <div className="golf-shop-rows-scroll">
          {golfShopCategories.map((category) => {
            const products = shop.products.filter(
              (product) =>
                product.category === category &&
                (filter === "All" ||
                  (filter === "Low"
                    ? product.onHand > 0 && product.onHand <= product.reorderAt
                    : product.onHand === 0)),
            );
            return (
              products.length > 0 && (
                <section key={category} aria-label={`${category} shelf`}>
                  <h3 className="golf-shop-group-heading">
                    <Badge variant="secondary">{category}</Badge>
                    <span />
                    <small>
                      {products.length} lines,{" "}
                      {products.filter((product) => product.onHand <= product.reorderAt).length} low
                    </small>
                  </h3>
                  <ul className="golf-shop-stock-list">
                    {products.map((product) => (
                      <li key={product.id} className="golf-shop-stock-row">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="golf-shop-stock-name" tabIndex={0}>
                              <strong>{product.name}</strong>
                              <small>{product.supplier}</small>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {product.name}
                            <br />
                            {product.sku} · {product.supplier}
                          </TooltipContent>
                        </Tooltip>
                        <span>{shopMoney(product.priceCents)}</span>
                        <span className="golf-shop-stock-track">
                          <span
                            style={{
                              width: `${Math.min(1, product.onHand / Math.max(1, product.reorderAt * 3)) * 100}%`,
                              background:
                                product.onHand <= product.reorderAt ? "#facc15" : "#91a396",
                            }}
                          />
                        </span>
                        <strong
                          className={
                            product.onHand === 0
                              ? "golf-shop-out"
                              : product.onHand <= product.reorderAt
                                ? "golf-shop-low"
                                : ""
                          }
                        >
                          {product.onHand}
                        </strong>
                        <small>{product.reorderAt}</small>
                        <StockActions product={product} open={open} remove={remove} />
                      </li>
                    ))}
                  </ul>
                </section>
              )
            );
          })}
          {!shop.products.some(
            (product) =>
              filter === "All" ||
              (filter === "Low"
                ? product.onHand > 0 && product.onHand <= product.reorderAt
                : product.onHand === 0),
          ) && <p className="golf-shop-empty">No items match this stock filter.</p>}
        </div>
        <footer className="golf-shop-footer">
          <strong>{shop.products.length} items</strong> on the shelves ·{" "}
          <strong>{shopMoney(summary.retailCents)}</strong> at shelf prices
        </footer>
      </ShopSection>
    </GolfClubCard>
  );
}
function RentalsView({
  book,
  open,
  apply,
}: Pick<GolfClubPageProps, "book"> & { open: OpenDialog; apply: Apply }) {
  const shop = readGolfClubShop(book);
  const [filter, setFilter] = useState("All");
  const active = shop.rentals.filter((rental) => rental.returnedAt === null);
  return (
    <GolfClubCard className="golf-shop-main-card" label="Rental equipment">
      <ShopSection
        title="Rental fleet"
        actions={
          <>
            <div className="golf-shop-desktop-scopes">
              <ShopChoice
                label="Show rentals"
                value={filter}
                onChange={setFilter}
                options={["All", "Out", "Late", "In the shop"]}
              />
            </div>
            <Button
              size="sm"
              className="golf-accent"
              onClick={(event) => open({ kind: "rental" }, event.currentTarget)}
            >
              <ArrowRightFromLine />
              Check out
            </Button>
          </>
        }
      >
        <div className="golf-shop-rows-scroll">
          {[0, 1, 2, 3].map((group) => {
            const equipment = golfShopEquipment
              .filter((row) => row.groupIndex === group)
              .filter((row) => {
                const rental = active.find((rental) => rental.equipmentId === row.id);
                return (
                  filter === "All" ||
                  (filter === "Out"
                    ? !!rental
                    : filter === "Late"
                      ? rental && rental.due < golfNowMinute
                      : !rental)
                );
              });
            return (
              equipment.length > 0 && (
                <section key={group} aria-label={equipment[0].plural}>
                  <h3 className="golf-shop-group-heading">
                    <Badge variant="secondary">{equipment[0].plural}</Badge>
                    <span />
                    <small>
                      {
                        active.filter(
                          (rental) =>
                            golfShopEquipment.find((row) => row.id === rental.equipmentId)
                              ?.groupIndex === group,
                        ).length
                      }{" "}
                      of {golfShopEquipment.filter((row) => row.groupIndex === group).length} out
                    </small>
                  </h3>
                  <ul>
                    {equipment.map((row) => {
                      const rental = active.find((rental) => rental.equipmentId === row.id);
                      return (
                        <li key={row.id} className="golf-shop-rental-row">
                          <div>
                            <strong>{row.label}</strong>
                            <small className="golf-shop-rental-desktop">{row.detail}</small>
                            <small className="golf-shop-rental-phone">
                              {rental
                                ? `${rental.customer}, due ${golfTime(rental.due)}`
                                : row.detail}
                            </small>
                          </div>
                          <div className="golf-shop-rental-player">
                            {rental ? (
                              <>
                                <GolfClubAvatar name={rental.customer} />
                                <div>
                                  <strong>{rental.customer}</strong>
                                  <small>Out at {golfTime(rental.start)}</small>
                                </div>
                              </>
                            ) : (
                              <small>In the shop, ready to go</small>
                            )}
                          </div>
                          <div className="golf-shop-rental-due">
                            {rental && (
                              <>
                                <strong>Due {golfTime(rental.due)}</strong>
                                <small>Out {golfTime(rental.start)}</small>
                              </>
                            )}
                          </div>
                          <Badge
                            className="golf-shop-rental-badge"
                            variant={
                              !rental
                                ? "success-light"
                                : rental.due < golfNowMinute
                                  ? "warning-light"
                                  : "secondary"
                            }
                          >
                            {!rental
                              ? "Available"
                              : rental.due < golfNowMinute
                                ? `${golfNowMinute - rental.due} min late`
                                : "Out"}
                          </Badge>
                          <Button
                            size="xs"
                            variant="secondary"
                            aria-label={`${rental ? "Check in" : "Check out"} ${row.label}`}
                            onClick={(event) =>
                              rental
                                ? apply(
                                    () => checkInGolfShopRental(book, rental.id),
                                    `${row.label} checked in`,
                                  )
                                : open({ kind: "rental", equipmentId: row.id }, event.currentTarget)
                            }
                          >
                            {rental ? "Check in" : "Check out"}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )
            );
          })}
        </div>
        <footer className="golf-shop-footer">
          <strong>
            {active.length} of {golfShopEquipment.length}
          </strong>{" "}
          out now · {golfShopEquipment.length - active.length} units ready to go
        </footer>
      </ShopSection>
    </GolfClubCard>
  );
}
function LessonActions({
  book,
  id,
  apply,
}: Pick<GolfClubPageProps, "book"> & { id: string; apply: Apply }) {
  const lesson = readGolfClubShop(book).lessons.find((row) => row.id === id)!;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Actions for ${lesson.customer}'s lesson at ${golfTime(lesson.minute)}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="golf-popup">
        {lesson.date === golfShopToday && lesson.minute <= golfNowMinute && (
          <DropdownMenuItem
            onSelect={() =>
              apply(
                () => changeGolfShopLesson(book, id, "Complete"),
                "Lesson marked taught and charged",
              )
            }
          >
            Mark taught
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => apply(() => changeGolfShopLesson(book, id, "Cancel"), "Lesson cancelled")}
        >
          Cancel lesson
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
function LessonsView({
  book,
  open,
  apply,
}: Pick<GolfClubPageProps, "book"> & { open: OpenDialog; apply: Apply }) {
  const shop = readGolfClubShop(book);
  const [day, setDay] = useState("Today");
  const [pro, setPro] = useState(golfShopCoaches[0].name.split(" ")[0]);
  const date = day === "Today" ? golfShopToday : golfShopNextDay;
  const lessons = shop.lessons.filter(
    (lesson) => lesson.date === date && lesson.status !== "Cancelled",
  );
  return (
    <GolfClubCard className="golf-shop-main-card" label="Lesson schedule">
      <ShopSection
        title="Lesson book"
        actions={
          <>
            <ShopChoice label="Day" value={day} onChange={setDay} options={["Today", "Tomorrow"]} />
            <Button
              size="sm"
              className="golf-accent golf-shop-desktop-book"
              onClick={(event) => open({ kind: "lesson", date }, event.currentTarget)}
            >
              <CalendarPlus />
              Book a lesson
            </Button>
          </>
        }
      >
        <div className="golf-shop-pro-switch">
          <ShopChoice
            label="View professional"
            value={pro}
            onChange={setPro}
            options={golfShopCoaches.map((coach) => coach.name.split(" ")[0])}
          />
        </div>
        <div className="golf-shop-rows-scroll">
          <table
            className="golf-shop-lessons-table"
            aria-label={`Lessons ${day.toLowerCase()} by professional and hour, 8 AM to 5 PM`}
          >
            <thead>
              <tr>
                <th>
                  <span className="sr-only">Hour</span>
                </th>
                {golfShopCoaches.map((coach) => (
                  <th
                    key={coach.id}
                    data-mobile-active={pro === coach.name.split(" ")[0]}
                    scope="col"
                  >
                    <strong>{coach.name}</strong>
                    <small>
                      {coach.role}, {shopMoney(coach.priceCents)},{" "}
                      {lessons.filter((lesson) => lesson.coachId === coach.id).length} of 9 booked
                    </small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 9 }, (_, index) => (index + 8) * 60).map((minute) => (
                <tr
                  key={minute}
                  data-current={
                    date === golfShopToday && Math.floor(golfNowMinute / 60) === minute / 60
                  }
                >
                  <th scope="row">
                    {golfTime(minute).replace(":00", "")}
                    {date === golfShopToday && Math.floor(golfNowMinute / 60) === minute / 60 && (
                      <small>Now</small>
                    )}
                  </th>
                  {golfShopCoaches.map((coach) => {
                    const lesson = lessons.find(
                      (row) => row.coachId === coach.id && row.minute === minute,
                    );
                    const future = date > golfShopToday || minute >= golfNowMinute;
                    return (
                      <td key={coach.id} data-mobile-active={pro === coach.name.split(" ")[0]}>
                        {lesson ? (
                          <div className="golf-shop-lesson" data-status={lesson.status}>
                            <GolfClubAvatar name={lesson.customer} color={minute} />
                            <div>
                              <strong>{lesson.customer}</strong>
                              <small>
                                {lesson.topic}
                                {lesson.status === "Completed" ? ", taught" : ""}
                              </small>
                            </div>
                            {lesson.status === "Booked" &&
                              (minute <= golfNowMinute && date === golfShopToday ? (
                                <Badge variant="success-light">Now</Badge>
                              ) : null)}
                            {lesson.status === "Booked" && (
                              <LessonActions book={book} id={lesson.id} apply={apply} />
                            )}
                          </div>
                        ) : future ? (
                          <Button
                            className="golf-shop-open-hour"
                            variant="ghost"
                            aria-label={`Book ${coach.name} at ${golfTime(minute)}`}
                            onClick={(event) =>
                              open(
                                { kind: "lesson", date, coachId: coach.id, minute },
                                event.currentTarget,
                              )
                            }
                          >
                            <CalendarPlus />
                            Open, book this hour
                          </Button>
                        ) : (
                          <span className="golf-shop-not-booked">Not booked</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer className="golf-shop-footer">
          <strong>{lessons.length}</strong> lessons {day.toLowerCase()} ·{" "}
          <strong>
            {shopMoney(
              lessons.reduce(
                (sum, lesson) =>
                  sum +
                  (golfShopCoaches.find((coach) => coach.id === lesson.coachId)?.priceCents ?? 0),
                0,
              ),
            )}
          </strong>{" "}
          in fees
        </footer>
      </ShopSection>
    </GolfClubCard>
  );
}
export function GolfClubShop({ book, onChange }: GolfClubPageProps) {
  const [tab, setTab] = useState("Today");
  const [dialog, setDialog] = useState<GolfShopDialogState | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [dialogOpener, setDialogOpener] = useState<HTMLElement | null>(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<{ sale?: GolfShopSale; product?: GolfShopProduct } | null>(
    null,
  );
  const summary = readGolfShopSummary(book);
  const open: OpenDialog = (state, element) => {
    opener.current = element;
    setDialogOpener(element);
    setError("");
    setDialog(state);
  };
  const apply: Apply = (work, notice) => {
    try {
      onChange(work(), notice);
      setError("");
      return true;
    } catch (cause) {
      setError((cause as Error).message);
      return false;
    }
  };
  const refund = (sale: GolfShopSale, element: HTMLElement) => {
    opener.current = element;
    setConfirm({ sale });
  };
  const remove = (product: GolfShopProduct, element: HTMLElement) => {
    opener.current = element;
    setConfirm({ product });
  };
  return (
    <main className="golf-club-page golf-shop-page" data-golf-club-page="shop">
      <Tabs value={tab} onValueChange={setTab} className="golf-club-layout golf-shop-layout">
        <header className="golf-club-title">
          <h1>Pro shop</h1>
          <p>
            <span className="golf-club-meta-unit">{shopMoney(summary.totalCents)} sold today</span>
            <span>·</span>
            <span className="golf-club-meta-unit">{summary.sales} sales</span>
            <span>·</span>
            <span className="golf-club-meta-unit">{summary.low.length} items low</span>
          </p>
        </header>
        <TabsList className="golf-club-tabs" aria-label="Pro shop sections">
          {["Today", "Stock", "Rentals", "Lessons"].map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tab} className="golf-club-content golf-shop-content">
          {tab === "Today" ? (
            <TodayView book={book} open={open} onRefund={refund} />
          ) : tab === "Stock" ? (
            <StockView book={book} open={open} remove={remove} />
          ) : tab === "Rentals" ? (
            <RentalsView book={book} open={open} apply={apply} />
          ) : (
            <LessonsView book={book} open={open} apply={apply} />
          )}
        </TabsContent>
        <ShopHighlights book={book} tab={tab} open={open} apply={apply} />
      </Tabs>
      {error && (
        <p className="golf-shop-error" role="alert">
          {error}
        </p>
      )}
      <GolfFeedback />
      {dialog && (
        <GolfShopDialog
          key={dialog.kind}
          state={dialog}
          book={book}
          onChange={onChange}
          close={() => setDialog(null)}
          opener={dialogOpener}
        />
      )}
      <Dialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      >
        <DialogContent
          className="golf-dialog golf-club-dialog golf-shop-dialog"
          onCloseAutoFocus={(event) => {
            if (opener.current?.isConnected) {
              event.preventDefault();
              opener.current.focus();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {confirm?.sale ? `Refund sale #${confirm.sale.number}?` : "Remove item?"}
            </DialogTitle>
            <DialogDescription>
              {confirm?.sale
                ? `${shopMoney(golfShopSaleTotal(confirm.sale))} will be refunded and its shelf items returned to stock.`
                : `${confirm?.product?.name ?? "This item"} will leave the shelves. Past receipts keep their item details.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (confirm?.sale) {
                  if (apply(() => refundGolfShopSale(book, confirm.sale!.id), "Sale refunded"))
                    setConfirm(null);
                } else if (confirm?.product) {
                  if (
                    apply(
                      () => removeGolfShopProduct(book, confirm.product!.id),
                      "Item removed from the shelves",
                    )
                  )
                    setConfirm(null);
                }
              }}
            >
              {confirm?.sale ? "Refund sale" : "Remove item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
