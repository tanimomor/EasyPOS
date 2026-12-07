import { ChevronDown, ListChecks, Plus, RotateCcw, ShoppingCart, ShoppingBasket, Truck, User, Wallet, Zap, MonitorSmartphone, BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatFixed, isoDate } from '@/shared/lib/format';
import { ButtonLink } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { qtyOf, useTradeStore } from '@/features/trade';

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
  const docs = useTradeStore((s) => s.docs);
  const [userOpen, setUserOpen] = useState(true);
  const today = isoDate();
  const sales = docs.filter((d) => d.kind === 'sale' && d.status !== 'Hold' && d.date === today);
  const returns = docs.filter((d) => d.kind === 'sales-return' && d.date === today);
  const salesAmount = sales.reduce((a, d) => a + d.net, 0);
  const returnsAmount = returns.reduce((a, d) => a + d.net, 0);

  return (
    <>
      <PageHeader title="Sales Dashboard" breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Sales Dashboard' }]} />
      <div className="stack">
        <section className="sd__banner">
          <b>Hi Demo</b> - Call in case of emergency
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
            <p className="sd__figure">{sales.length}</p>
            <p className="muted">Amount: {formatFixed(salesAmount)}</p>
            <ShoppingCart className="sd__icon" size={22} aria-hidden="true" />
          </article>
          <article className="sd__stat sd__stat--yellow">
            <p className="sd__label">TODAY&apos;S RETURNS</p>
            <p className="sd__figure">{returns.length}</p>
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
                <p className="sd__figure">Demo</p>
                <p className="muted">Main store</p>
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
