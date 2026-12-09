import { Gift, Ticket } from 'lucide-react';
import { addDays } from '../dates';
import { formatDate, formatFixed, isoDate } from '@/shared/lib/format';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { coupons, giftCards, type Coupon, type GiftCard } from '../others-data';

const randomCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

export function CouponEntryPage() {
  return (
    <RecordForm<Coupon>
      title="New Coupon"
      description="Set up a discount code customers can apply at checkout."
      collection={coupons}
      refKey="code"
      noun="Coupon"
      listPath="/others/coupon-list"
      listLabel="List"
      submitLabel="Save Coupon"
      print={false}
      blank={() => ({ name: '', code: randomCode(), type: 'Percent', discount: 0, usageLimit: '', used: 0, start: isoDate(), end: addDays(isoDate(), 31), description: '', active: true })}
      validate={(d) => {
        if (!(Number(d.discount) > 0)) return 'Discount must be more than zero.';
        if (d.type === 'Percent' && Number(d.discount) > 100) return 'A percent discount cannot be more than 100.';
        return String(d.end) < String(d.start) ? 'End Date must be after the Start Date.' : null;
      }}
      sections={[
        {
          cols: 2,
          fields: [
            { key: 'name', label: 'Coupon Name', placeholder: 'e.g. Summer Sale', required: true, hint: 'Internal label for this campaign.' },
            { key: 'code', label: 'Coupon Code', required: true, hint: 'What customers type at checkout.' },
            { key: 'type', label: 'Discount Type', kind: 'select', options: ['Percent', 'Fixed'], required: true },
            { key: 'discount', label: 'Discount', kind: 'number', required: true, hint: 'Value of the discount.' },
            { key: 'usageLimit', label: 'Usage Limit', kind: 'number', placeholder: 'Unlimited', hint: 'Total times this code can be redeemed.' },
            { key: 'start', label: 'Start Date', kind: 'date', required: true },
            { key: 'end', label: 'End Date', kind: 'date', required: true },
            { key: 'description', label: 'Description', kind: 'textarea' },
            { key: 'active', label: 'Active', kind: 'switch', hint: 'Inactive coupons cannot be redeemed.' },
          ],
        },
      ]}
    >
      {(d: Draft) => (
        <aside className="card" aria-label="Live Preview" style={{ padding: 16 }}>
          <p className="stat__label">Live Preview</p>
          <p className="hub__title" style={{ color: 'var(--color-brand-text)' }}>
            <Ticket size={18} aria-hidden="true" /> {d.type === 'Percent' ? `${Number(d.discount) || 0}% OFF` : `৳${Number(d.discount) || 0} OFF`}
          </p>
          <p>
            <b>{String(d.name) || 'Coupon Name'}</b> · CODE <span className="code">{String(d.code) || 'XXXXXX'}</span>
          </p>
          <p className="muted">
            {formatDate(String(d.start))} → {formatDate(String(d.end))} · {d.usageLimit === '' ? 'Unlimited' : `${d.usageLimit} uses`}
          </p>
        </aside>
      )}
    </RecordForm>
  );
}

export function CouponListPage() {
  return (
    <RecordList<Coupon>
      title="Coupon Code List"
      description="Manage coupon codes"
      collection={coupons}
      addLabel="Add New Coupon"
      addPath="/others/coupon"
      placeholder="Search by name, code or description..."
      textOf={(c) => `${c.name} ${c.code} ${c.description}`}
      columns={[
        { header: 'Coupon Name', cell: (c) => c.name, text: (c) => c.name },
        { header: 'Code', cell: (c) => <span className="code code--danger">{c.code}</span> },
        { header: 'Type', cell: (c) => mutedCell(c.type) },
        { header: 'Discount', numeric: true, cell: (c) => (c.type === 'Percent' ? `${formatFixed(Number(c.discount))}%` : formatFixed(Number(c.discount))) },
        { header: 'Usage', cell: (c) => mutedCell(`${c.used} / ${c.usageLimit === '' ? '∞' : c.usageLimit}`) },
        { header: 'Start Date', cell: (c) => mutedCell(formatDate(c.start)) },
        { header: 'End Date', cell: (c) => mutedCell(formatDate(c.end)) },
        { header: 'Status', cell: (c) => (c.active ? statusPill('Active') : statusPill('Inactive', 'neutral')) },
      ]}
    />
  );
}

export function GiftCardEntryPage() {
  const count = giftCards.useRows((s) => s.rows.length);
  return (
    <RecordForm<GiftCard>
      title="New Gift Card"
      description="Issue a prepaid gift card a customer can redeem at checkout."
      collection={giftCards}
      refKey="cardNo"
      noun="Gift card"
      listPath="/others/gift-card-list"
      listLabel="List"
      submitLabel="Save Gift Card"
      print={false}
      blank={() => ({ cardNo: `GC-${isoDate().slice(0, 4)}-${String(count + 1).padStart(4, '0')}`, customer: '', issued: isoDate(), expiry: addDays(isoDate(), 182), amount: 0, active: true })}
      validate={(d) => (Number(d.amount) > 0 ? null : 'Amount must be more than zero.')}
      sections={[
        {
          cols: 2,
          fields: [
            { key: 'cardNo', label: 'Gift Card Number', required: true, hint: 'Unique code printed or shown on the card.' },
            { key: 'customer', label: 'Customer', placeholder: 'Customer name', required: true, hint: 'Person the card is issued to.' },
            { key: 'issued', label: 'Issued Date', kind: 'date', required: true },
            { key: 'expiry', label: 'Expiry Date', kind: 'date', required: true },
            { key: 'amount', label: 'Amount', kind: 'number', required: true, hint: 'Face value loaded onto this card.' },
            { key: 'active', label: 'Active', kind: 'switch', hint: 'Inactive cards cannot be redeemed.' },
          ],
        },
      ]}
    >
      {(d: Draft) => (
        <aside className="card" aria-label="Live Preview" style={{ padding: 16 }}>
          <p className="stat__label">Live Preview</p>
          <p className="hub__title">
            <Gift size={18} aria-hidden="true" /> ৳ {formatFixed(Number(d.amount) || 0)}
          </p>
          <p className="code">{String(d.cardNo)}</p>
          <p className="muted">
            Holder: {String(d.customer) || '—'} · Valid until {formatDate(String(d.expiry))}
          </p>
        </aside>
      )}
    </RecordForm>
  );
}

export function GiftCardListPage() {
  return (
    <RecordList<GiftCard>
      title="Gift Card List"
      description="Manage gift cards"
      collection={giftCards}
      addLabel="Add New Gift Card"
      addPath="/others/gift-card"
      placeholder="Search by gift card or customer..."
      textOf={(g) => `${g.cardNo} ${g.customer}`}
      columns={[
        { header: 'Gift Card', cell: (g) => <span className="code code--danger">{g.cardNo}</span> },
        { header: 'Customer', cell: (g) => g.customer, text: (g) => g.customer },
        { header: 'Issued Date', cell: (g) => mutedCell(formatDate(g.issued)) },
        { header: 'Expiry Date', cell: (g) => mutedCell(formatDate(g.expiry)) },
        { header: 'Amount', numeric: true, cell: (g) => formatFixed(Number(g.amount)) },
        { header: 'Status', cell: (g) => (g.active ? statusPill('Active') : statusPill('Inactive', 'neutral')) },
      ]}
    />
  );
}
