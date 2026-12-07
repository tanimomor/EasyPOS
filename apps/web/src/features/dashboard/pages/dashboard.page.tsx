import { Calendar, CircleAlert, FileText, Gift, Info, Package, Rocket, ShoppingCart, Truck, TrendingUp, UserCheck, Users, Wallet, ShoppingBag, RotateCcw, ArrowUpLeft, ArrowDownRight, Flag, Layers } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { clientsApi, type Client } from '@/features/clients';
import type { PurchaseSummaryDto, SalesSummaryDto } from '@easypos/shared';
import { productsApi, type Item } from '@/features/items';
import { tradeApi, type Doc } from '@/features/trade';
import { cx } from '@/shared/lib/cx';
import { formatFixed, formatNumber, isoDate } from '@/shared/lib/format';
import { toTaka } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { notInDesign } from '@/shared/ui/toast';
import { BarChart, Donut, short } from '../components/charts';
import { GreetingBanner } from '../components/greeting-banner';
import { SectionCard } from '../components/section-card';
import { booksOf, change, customersOverview, longDate, MONTH_NAMES, monthly, rangeSeries, RANGES, total, type Range } from '../dashboard-data';
import { usePrefs } from '../prefs-store';

type Period = 'This month' | 'This year' | 'All time';
const PERIOD_KEY = { 'This month': 'month', 'This year': 'year', 'All time': 'all' } as const;

const SLICE_COLORS = ['var(--color-brand)', 'var(--chart-purchase)', 'var(--chart-sales)', 'var(--status-held-bg)', 'var(--tint-lavender-ink)', 'var(--color-dark-pill)'];

function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: T[]; onChange: (v: T) => void }) {
  return (
    <span className="dpick">
      <Calendar size={13} aria-hidden="true" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </span>
  );
}

const ReportLink = () => (
  <Link to="/reports" className="dreport">
    <FileText size={13} aria-hidden="true" /> Report
  </Link>
);

const Badge = ({ value, down }: { value: number | null; down?: boolean }) => (
  <span className={cx('dbadge', down && 'dbadge--down')}>
    {down ? <ArrowDownRight size={11} aria-hidden="true" /> : <ArrowUpLeft size={11} aria-hidden="true" />} {value ?? 0}%
  </span>
);

function GettingStarted({ steps }: { steps: Array<{ text: string; done: boolean; to: string; onClick?: () => void }> }) {
  const hide = usePrefs((s) => s.hideGettingStarted);
  const done = steps.filter((s) => s.done).length;
  return (
    <section className="card dstart" aria-label="Getting started">
      <header>
        <h2>
          <Rocket size={16} aria-hidden="true" /> শুরু করুন — আপনার প্রথম ধাপগুলো
        </h2>
        <button type="button" className="dstart__hide" onClick={hide}>
          আর দেখাবেন না
        </button>
      </header>
      <p className="muted">এই ধাপগুলো অনুসরণ করে নিজে নিজেই সফটওয়্যার ব্যবহার শিখে নিন। প্রতিটি ধাপে একটি গাইডেড টিউটোরিয়াল চালু হবে।</p>
      <div className="dstart__bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} aria-label="Steps done">
        <span style={{ width: `${(done / steps.length) * 100}%` }}>
          {done}/{steps.length}
        </span>
      </div>
      <ol>
        {steps.map((s) => (
          <li key={s.text} className={cx(s.done && 'is-done')}>
            <Link to={s.to} onClick={s.onClick}>
              {s.text}
            </Link>
            <span className={cx('dstart__pill', s.done ? 'dstart__pill--done' : 'dstart__pill--todo')}>{s.done ? 'সম্পন্ন' : 'বাকি'}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Everything the Dashboard asks the server for. A part the person may not see (purchases, for a cashier) stays empty. */
function useDashboardData() {
  const [sales, setSales] = useState<SalesSummaryDto | null>(null);
  const [purchases, setPurchases] = useState<PurchaseSummaryDto | null>(null);
  const [lowStock, setLowStock] = useState<Item[] | null>(null);
  const [counts, setCounts] = useState<{ products: number; categories: number } | null>(null);
  const [clientCounts, setClientCounts] = useState({ customers: 0, suppliers: 0 });
  const [dues, setDues] = useState<Client[]>([]);
  const [recentSales, setRecentSales] = useState<Doc[]>([]);
  const [recentPurchases, setRecentPurchases] = useState<Doc[]>([]);
  useEffect(() => {
    const keep = <T,>(promise: Promise<T>, set: (value: T) => void, otherwise?: () => void) => void promise.then(set).catch(() => otherwise?.());
    keep(productsApi.list({ page: 1, limit: 5, sort: 'stock', flags: ['active'] }), (p) => setLowStock(p.items), () => setLowStock([]));
    keep(productsApi.stats(), setCounts);
    keep(tradeApi.salesSummary(), setSales);
    keep(tradeApi.purchaseSummary(), setPurchases);
    keep(clientsApi.stats(), setClientCounts);
    keep(clientsApi.list({ page: 1, limit: 4, sort: 'due', kind: 'customer' }), (p) => setDues(p.items));
    keep(tradeApi.list('sale', { page: 1, limit: 5 }), (p) => setRecentSales(p.items));
    keep(tradeApi.list('purchase', { page: 1, limit: 5 }), (p) => setRecentPurchases(p.items));
  }, []);
  return { sales, purchases, lowStock, counts, clientCounts, dues, recentSales, recentPurchases };
}

export function DashboardPage() {
  const { sales, purchases, lowStock, counts, clientCounts, dues, recentSales, recentPurchases } = useDashboardData();
  const { hideStart, reportSeen, markReportSeen } = usePrefs();
  const today = isoDate();

  const [range, setRange] = useState<Range>('1W');
  const [overview, setOverview] = useState<'Today' | 'Weekly' | 'Monthly'>('Today');
  const [recentOrder, setRecentOrder] = useState<'Latest' | 'Highest amount'>('Latest');
  const [year, setYear] = useState(today.slice(0, 4));
  const [tab, setTab] = useState<'Sales' | 'Purchase' | 'Expenses'>('Sales');
  const [custPeriod, setCustPeriod] = useState<Period>('This month');
  const [duePeriod, setDuePeriod] = useState<Period>('This month');
  const [catPeriod, setCatPeriod] = useState<'Today' | 'Weekly'>('Today');

  const books = useMemo(() => booksOf(sales, purchases), [sales, purchases]);
  const series = useMemo(() => rangeSeries(books, range, today), [books, range, today]);
  const sold = (sales?.topProducts ?? []).map((p) => ({ ...p, price: toTaka(p.price), amount: toTaka(p.amount) }));
  const recent = (sales?.recent[recentOrder === 'Latest' ? 'latest' : 'highest'] ?? []).map((r) => ({ ...r, price: toTaka(r.price) }));
  const stats = useMemo(() => monthly(books.days, year), [books, year]);
  const prevStats = useMemo(() => monthly(books.days, String(Number(year) - 1)), [books, year]);
  const top = (sales?.topCustomers[PERIOD_KEY[custPeriod]] ?? []).map((p) => ({ ...p, place: p.place || 'Unknown', amount: toTaka(p.amount) }));
  const cats = sales?.categories[catPeriod === 'Today' ? 'today' : 'week'] ?? [];
  const ov = useMemo(() => customersOverview(books.days, overview, today), [books, overview, today]);

  const pendingDeliveries = sales?.pendingDeliveries ?? 0;
  const years = [...new Set([today.slice(0, 4), ...books.days.map((d) => d.date.slice(0, 4))])].sort().reverse();
  const tabRows = tab === 'Sales' ? recentSales : tab === 'Purchase' ? recentPurchases : [];

  const steps = [
    { text: '১. প্রথম আইটেম যোগ করুন', done: (counts?.products ?? 0) > 0, to: '/inventory/item/add-item' },
    { text: '২. কাস্টমার যোগ করুন', done: clientCounts.customers > 0, to: '/client/add' },
    { text: '৩. প্রথম বিক্রয় করুন', done: books.days.some((d) => d.kind === 'sale'), to: '/sales/add' },
    { text: '৪. বিক্রয় রিপোর্ট দেখুন', done: reportSeen, to: '/reports', onClick: markReportSeen },
  ];

  const cards = [
    { label: 'Total Sales', value: toTaka(sales?.totals.sale ?? 0), to: '/sales/list', Icon: FileText, tone: 'green' },
    { label: 'Total Sales Return', value: toTaka(sales?.totals.salesReturn ?? 0), to: '/sales/returned-list', Icon: RotateCcw, tone: 'red' },
    { label: 'Total Purchase', value: toTaka(purchases?.totals.purchase ?? 0), to: '/purchase/list', Icon: Gift, tone: 'blue' },
    { label: 'Total Purchase Return', value: toTaka(purchases?.totals.purchaseReturn ?? 0), to: '/purchase/returned-list', Icon: ShoppingBag, tone: 'amber' },
  ] as const;

  return (
    <div className="stack">
      {!hideStart && <GettingStarted steps={steps} />}
      <GreetingBanner />

      <div className="dcards">
        {cards.map(({ label, value, to, Icon, tone }) => (
          <Link key={label} to={to} className={`dcard dcard--${tone}`}>
            <span className="dcard__icon" aria-hidden="true">
              <Icon size={22} />
            </span>
            <span>
              <small>{label}</small>
              <b>{formatNumber(value)}</b>
            </span>
          </Link>
        ))}
      </div>

      <div className="dgrid dgrid--wide">
        <SectionCard
          icon={ShoppingCart}
          title="Sales & Purchase"
          actions={
            <div className="dranges" role="group" aria-label="Range">
              {RANGES.map((r) => (
                <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
                  {r}
                </button>
              ))}
            </div>
          }
        >
          <div className="dtotals">
            <p>
              <span className="dot dot--purchase" aria-hidden="true" /> Total Purchase <b>{short(total(series.purchase))}</b>
            </p>
            <p>
              <span className="dot dot--sales" aria-hidden="true" /> Total Sales <b>{short(total(series.sales))}</b>
            </p>
          </div>
          <ul className="dlegend" aria-label="Legend">
            <li>
              <span className="dot dot--sales" aria-hidden="true" /> Sales
            </li>
            <li>
              <span className="dot dot--purchase" aria-hidden="true" /> Purchase
            </li>
          </ul>
          <BarChart
            label={`Sales ${formatNumber(total(series.sales))} and purchase ${formatNumber(total(series.purchase))} for ${range}`}
            labels={series.labels}
            every={range === '1D' ? 3 : range === '1M' ? 5 : range === '3M' ? 2 : 1}
            series={[
              { name: 'Sales', color: 'var(--chart-sales)', values: series.sales },
              { name: 'Purchase', color: 'var(--chart-purchase)', values: series.purchase },
            ]}
          />
        </SectionCard>

        <SectionCard
          icon={Info}
          tone="lavender"
          title="Overall Information"
          actions={
            <Button variant="primary" small icon={<FileText size={14} />} onClick={() => notInDesign('See My Collection')}>
              See My Collection
            </Button>
          }
        >
          <div className="dtiles">
            <div className="dtile dtile--blue">
              <UserCheck size={20} aria-hidden="true" />
              <small>Suppliers</small>
              <b>{clientCounts.suppliers}</b>
            </div>
            <div className="dtile dtile--yellow">
              <Users size={20} aria-hidden="true" />
              <small>Customer</small>
              <b>{clientCounts.customers}</b>
            </div>
            <div className="dtile dtile--green">
              <Truck size={20} aria-hidden="true" />
              <small>Delivery</small>
              <b>{pendingDeliveries}</b>
            </div>
          </div>
          <div className="dover">
            <div className="dover__head">
              <h3>Customers Overview</h3>
              <Pick label="Customers overview period" value={overview} options={['Today', 'Weekly', 'Monthly']} onChange={setOverview} />
            </div>
            <div className="dover__body">
              <Donut
                label={`${ov.sales} sales and ${ov.returns} returns`}
                size={120}
                slices={[
                  { name: 'Sales', value: ov.sales, color: 'var(--chart-sales)' },
                  { name: 'Return', value: ov.returns, color: 'var(--chart-expense)' },
                ]}
              />
              <div className="dover__num">
                <b>{ov.sales}</b>
                <span className="dover__sales">Sales</span>
                <Badge value={ov.salesChange} />
              </div>
              <div className="dover__num">
                <b>{ov.returns}</b>
                <span className="dover__return">Return</span>
                <Badge value={ov.returnsChange} />
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="dgrid dgrid--3">
        <SectionCard icon={Package} tone="pink" title="Top Selling Products" actions={<ReportLink />}>
          <ul className="dlist">
            {sold.length === 0 && <li className="muted">No sales yet.</li>}
            {sold.map((p) => (
              <li key={p.productId}>
                <div>
                  <b>{p.name}</b>
                  <p className="muted">
                    <span className="dprice">{formatFixed(p.price)}</span> <span className="ddot" aria-hidden="true" /> {formatFixed(p.qty).replace(/\.00$/, '.00')}+ Sales
                  </p>
                </div>
                <span className="dpill dpill--green">{formatFixed(p.amount)}</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard icon={CircleAlert} tone="red" title="Low Stock Products" actions={<ReportLink />}>
          <ul className="dlist">
            {lowStock === null && <li className="muted">Loading...</li>}
            {lowStock?.length === 0 && <li className="muted">No items yet.</li>}
            {lowStock?.map((i) => (
              <li key={i.id}>
                <div>
                  <b>{i.name}</b>
                  <p className="muted"># {i.code}</p>
                </div>
                <div className="dstock">
                  <small>Stock</small>
                  <b className={i.stock <= 0 ? 'is-low' : undefined}>{i.stock}</b>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard icon={Package} tone="pink" title="Recent Sales" actions={<Pick label="Recent sales order" value={recentOrder} options={['Latest', 'Highest amount']} onChange={setRecentOrder} />}>
          <ul className="dlist">
            {recent.length === 0 && <li className="muted">No sales yet.</li>}
            {recent.map((r) => (
              <li key={r.key}>
                <div>
                  <b>{r.name}</b>
                  <p className="muted">
                    Qty: {r.qty} <span className="ddot" aria-hidden="true" /> {formatNumber(r.price)}
                  </p>
                </div>
                <span className="dpill dpill--green">● Completed</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="dgrid dgrid--wide2">
        <SectionCard icon={TrendingUp} tone="red" title="Sales Statistics" actions={<Pick label="Year" value={year} options={years} onChange={setYear} />}>
          <div className="dchips">
            <div className="dchip dchip--rev">
              <b>
                {short(total(stats.revenue))} <Badge value={change(total(stats.revenue), total(prevStats.revenue))} />
              </b>
              <span>Revenue</span>
            </div>
            <div className="dchip dchip--exp">
              <b>
                {short(total(stats.expense))} <Badge value={change(total(stats.expense), total(prevStats.expense))} down />
              </b>
              <span>Expense</span>
            </div>
          </div>
          <BarChart
            diverging
            label={`Revenue ${formatNumber(total(stats.revenue))} and expense ${formatNumber(total(stats.expense))} in ${year}`}
            labels={MONTH_NAMES}
            series={[
              { name: 'Revenue', color: 'var(--chart-sales)', values: stats.revenue },
              { name: 'Expense', color: 'var(--chart-expense)', values: stats.expense },
            ]}
          />
        </SectionCard>

        <SectionCard icon={Flag} tone="brand" title="Recent Transactions">
          <div className="dtabs" role="tablist" aria-label="Recent transactions">
            {(['Sales', 'Purchase', 'Expenses'] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>{tab === 'Sales' ? 'Customer' : tab === 'Purchase' ? 'Supplier' : 'Type'}</th>
                  {tab === 'Sales' && <th>Status</th>}
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {tabRows.length === 0 && (
                  <tr>
                    <td className="table__empty" colSpan={4}>
                      {tab === 'Expenses' ? 'Expenses are not in the design yet, so none are shown.' : 'No transactions yet.'}
                    </td>
                  </tr>
                )}
                {tabRows.map((d) => (
                  <tr key={d.id}>
                    <td className="muted">{longDate(d.date)}</td>
                    <td>
                      <b>{d.clientName}</b>
                      <br />
                      <Link className="code" to={tab === 'Sales' ? '/sales/list' : '/purchase/list'}>
                        #{d.invoiceNo}
                      </Link>
                    </td>
                    {tab === 'Sales' && (
                      <td>
                        <span className="badge badge--held">Billed</span>
                      </td>
                    )}
                    <td className="num">
                      <b>{formatNumber(d.net)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      <div className="dgrid dgrid--3">
        <SectionCard icon={Users} tone="brand" title="Top Customers" actions={<><Pick label="Top customers period" value={custPeriod} options={['This month', 'This year', 'All time']} onChange={setCustPeriod} /><ReportLink /></>}>
          <ul className="dlist">
            {top.length === 0 && <li className="muted">No sales in this period.</li>}
            {top.map((p) => (
              <li key={p.name}>
                <div>
                  <b>{p.name}</b>
                  <p className="muted">
                    ◎ {p.place} <span className="ddot" aria-hidden="true" /> {p.invoices} Invoice
                  </p>
                </div>
                <b>{formatNumber(p.amount)}</b>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard icon={Wallet} tone="cream" title="Top Due Customers" actions={<><Pick label="Top due customers period" value={duePeriod} options={['This month', 'This year', 'All time']} onChange={setDuePeriod} /><ReportLink /></>}>
          <ul className="dlist">
            {dues.length === 0 && <li className="muted">No customer owes anything.</li>}
            {dues.map((c) => (
              <li key={c.id}>
                <div>
                  <b>{c.name}</b>
                  <p className="muted">◎ {c.district || c.address || 'Unknown'}</p>
                </div>
                <b>{formatNumber(c.balance)}</b>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard icon={Layers} tone="brand" title="Top Categories" actions={<Pick label="Top categories period" value={catPeriod} options={['Today', 'Weekly']} onChange={setCatPeriod} />}>
          <div className="dcat">
            <Donut
              size={190}
              label={cats.length ? `Top categories: ${cats.map((c) => `${c.name} ${c.count}`).join(', ')}` : 'No category sold in this period'}
              slices={cats.map((c, i) => ({ name: c.name, value: c.count, color: SLICE_COLORS[i % SLICE_COLORS.length]! }))}
            />
            {cats.length > 0 && (
              <ul className="dlegend dlegend--col" aria-label="Categories">
                {cats.map((c, i) => (
                  <li key={c.name}>
                    <span className="dot" style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }} aria-hidden="true" /> {c.name} <b>{c.count}</b>
                  </li>
                ))}
              </ul>
            )}
            <h3>Category Statistics</h3>
            <ul className="dstats">
              <li>
                <span className="dot dot--lav" aria-hidden="true" /> Total Number Of Categories <b>{counts?.categories ?? 0}</b>
              </li>
              <li>
                <span className="dot dot--brand" aria-hidden="true" /> Total Number Of Products <b>{counts?.products ?? 0}</b>
              </li>
            </ul>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

