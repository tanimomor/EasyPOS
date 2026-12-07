import { ChevronDown, ListChecks, Plus, RotateCcw, ShoppingCart, ShoppingBasket, Truck, User, Wallet, Zap, MonitorSmartphone, BarChart3 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatFixed, isoDate } from '@/shared/lib/format';
import { ButtonLink } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { useAuth } from '@/features/auth/auth-store';
import { qtyOf, tradeApi, type Doc } from '@/features/trade';
import { messageOf } from '@/shared/api/http';
import { toTaka } from '@/shared/lib/money';
import { toastError } from '@/shared/ui/toast';

const ACTIONS = [
  { to: '/sales/add', label: 'New Sale', Icon: ShoppingCart, tone: 'brand' },
  { to: '/sales/pos', label: 'POS Sales', Icon: MonitorSmartphone, tone: 'green' },
  { to: '/sales/order', label: 'Sales Order', Icon: ShoppingBasket, tone: 'blue' },
  { to: '/sales/return', label: 'Sales Return', Icon: RotateCcw, tone: 'yellow' },
  { to: '/sales/delivery', label: 'Delivery', Icon: Truck, tone: 'red' },
  { to: '/sales/list', label: 'Sales List', Icon: ListChecks, tone: 'dark' },
] as const;

/** Sales Dashboard: the shortcuts, and how today is going. */
export function SalesDashboardPage() {
  const { user, tenant } = useAuth();
  const [userOpen, setUserOpen] = useState(true);
  const today = isoDate();
  const [sales, setSales] = useState<Doc[]>([]);
  const [totals, setTotals] = useState({ sales: 0, salesAmount: 0, returns: 0, returnsAmount: 0 });

  useEffect(() => {
    Promise.all([tradeApi.salesSummary(), tradeApi.list('sale', { page: 1, limit: 20, from: today, to: today })])
      .then(([summary, list]) => {
        const day = (kind: 'sale' | 'sales-return') => summary.days.find((d) => d.date === today && d.kind === kind);
        setTotals({ sales: day('sale')?.count ?? 0, salesAmount: toTaka(day('sale')?.net ?? 0), returns: day('sales-return')?.count ?? 0, returnsAmount: toTaka(day('sales-return')?.net ?? 0) });
        setSales(list.items);
      })
      .catch((err) => toastError(messageOf(err)));
  }, [today]);
  const { salesAmount, returnsAmount } = totals;

  return (
    <>
      <PageHeader title="Sales Dashboard" breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Sales Dashboard' }]} />
      <div className="stack">
        <section className="sd__banner">
          <b>Hi {user?.name}</b> - Call in case of emergency
        </section>

        <section className="sd__actions" aria-label="Quick Actions">
          <h2>
            <Zap size={18} aria-hidden="true" /> Quick Actions
          </h2>
          <div className="sd__tiles">
            {ACTIONS.map(({ to, label, Icon, tone }) => (
              <Link key={to} to={to} className={`sd__tile sd__tile--${tone}`}>
                <Icon size={26} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
        </section>

        <h2 className="sd__h">
          <BarChart3 size={16} aria-hidden="true" /> Statistics Overview
        </h2>
        <div className="sd__stats">
          <article className="sd__stat sd__stat--green">
            <p className="sd__label">TODAY&apos;S SALES</p>
            <p className="sd__figure">{totals.sales}</p>
            <p className="muted">Amount: {formatFixed(salesAmount)}</p>
            <ShoppingCart className="sd__icon" size={22} aria-hidden="true" />
          </article>
          <article className="sd__stat sd__stat--yellow">
            <p className="sd__label">TODAY&apos;S RETURNS</p>
            <p className="sd__figure">{totals.returns}</p>
            <p className="muted">Amount: {formatFixed(returnsAmount)}</p>
            <RotateCcw className="sd__icon" size={22} aria-hidden="true" />
          </article>
          <article className="sd__stat sd__stat--blue">
            <p className="sd__label">NET SALES TODAY</p>
            <p className="sd__figure">{formatFixed(salesAmount - returnsAmount)}</p>
            <p className="muted">Sales - Returns</p>
            <Wallet className="sd__icon" size={22} aria-hidden="true" />
          </article>
          <article className="sd__stat sd__stat--violet">
            <button type="button" className="sd__chev" aria-expanded={userOpen} aria-label="Show or hide the user information" onClick={() => setUserOpen(!userOpen)}>
              <ChevronDown size={16} />
            </button>
            <p className="sd__label">USER INFORMATION</p>
            {userOpen && (
              <>
                <p className="sd__figure">{user?.name}</p>
                <p className="muted">{tenant?.name}</p>
              </>
            )}
            <User className="sd__icon" size={22} aria-hidden="true" />
          </article>
        </div>

        <h2 className="sd__h">
          <ListChecks size={16} aria-hidden="true" /> Recent Sales (Today)
        </h2>
        <section className="card">
          {sales.length === 0 ? (
            <div className="sd__empty">
              <ShoppingCart size={48} aria-hidden="true" />
              <p>No sales found for today</p>
              <ButtonLink variant="primary" to="/sales/add" icon={<Plus size={18} />}>
                Create New Sale
              </ButtonLink>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ref.</th>
                    <th>Name</th>
                    <th>Date</th>
                    <th className="num">Qty</th>
                    <th className="num">Net</th>
                    <th className="num">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((d) => (
                    <tr key={d.id}>
                      <td className="code">{d.invoiceNo}</td>
                      <td>{d.clientName}</td>
                      <td>{formatDate(d.date)}</td>
                      <td className="num">{qtyOf(d)}</td>
                      <td className="num">{formatFixed(d.net)}</td>
                      <td className="num">{formatFixed(d.due)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
