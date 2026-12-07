import { beforeEach, describe, expect, it } from 'vitest';
import { balanceOf, resetClientsStore, useClientsStore } from '@/features/clients';
import { resetItemsStore, useItemsStore } from '@/features/items/items-store';
import { totalsOf } from '../calc';
import { resetTradeStore, useTradeStore } from '../trade-store';
import type { DocDraft, DocKind, Line } from '../types';

const t = () => useTradeStore.getState();

beforeEach(() => {
  resetItemsStore();
  resetClientsStore();
  resetTradeStore();
});

const supplier = () => useClientsStore.getState().clients.find((c) => c.type === 'Supplier')!;
const customer = () => useClientsStore.getState().clients.find((c) => c.name === 'Rahim Store')!;
const item = () => useItemsStore.getState().items.find((i) => i.code === 'I126183')!;

const line = (qty: number, price = 100, extra: Partial<Line> = {}): Line => {
  const i = item();
  return { key: `k${Math.random()}`, itemId: i.id, code: i.code, name: i.name, unit: 'Pcs', qty, damageQty: 0, price, discount: 0, billingPrice: price, rsPrice: 150, wsPrice: 120, note: '', ...extra };
};
const draft = (kind: DocKind, over: Partial<DocDraft> = {}): DocDraft => ({
  kind, date: '2026-12-07', clientId: supplier().id, lines: [line(10)], remarks: '', sendSms: false, transport: 0, others: 0, discountPct: 0, discount: 0, cash: 0, orderId: '', refId: '', employee: '', ...over,
});

describe('totals', () => {
  it('adds transport and other charges and takes the discount off', () => {
    const r = totalsOf('purchase', [line(10, 100)], { transport: 50, others: 25, discount: 75, cash: 400 });
    expect(r).toMatchObject({ total: 1000, net: 1000, due: 600 });
  });
  it('a return counts the damaged pieces too', () => {
    expect(totalsOf('purchase-return', [line(2, 100, { damageQty: 1 })], { transport: 0, others: 0, discount: 0, cash: 0 }).total).toBe(300);
  });
  it('a sale takes the per-piece discount off the price', () => {
    expect(totalsOf('sale', [line(3, 100, { discount: 10 })], { transport: 0, others: 0, discount: 0, cash: 0 }).total).toBe(270);
  });
});

describe('purchase', () => {
  it('adds stock, sets the new prices and puts the due on the supplier account', () => {
    const before = item().stock;
    const s = supplier();
    const r = t().submitDoc(draft('purchase', { cash: 400 }));
    expect(r.ok).toBe(true);
    expect(item().stock).toBe(before + 10);
    expect(item()).toMatchObject({ purchasePrice: 100, salesPrice: 150, wholesalePrice: 120 });
    // we paid 400 of 1000: we still owe 600, so the supplier "owes us" -600
    expect(balanceOf(useClientsStore.getState(), s.id)).toBe(-600);
  });
  it('needs a supplier and at least one row', () => {
    expect(t().submitDoc(draft('purchase', { clientId: '' })).ok).toBe(false);
    expect(t().submitDoc(draft('purchase', { lines: [] })).ok).toBe(false);
  });
  it('will not take a customer as the supplier', () => {
    expect(t().submitDoc(draft('purchase', { clientId: customer().id })).ok).toBe(false);
  });
  it('counts the invoice number up', () => {
    const first = t().nextInvoiceNo('purchase');
    const r = t().submitDoc(draft('purchase'));
    expect(r.ok && r.value.invoiceNo).toBe(first);
    expect(t().nextInvoiceNo('purchase')).not.toBe(first);
  });
  it('closes the order it was made from', () => {
    const order = t().docs.find((d) => d.kind === 'purchase-order' && d.status === 'Pending')!;
    t().submitDoc(draft('purchase', { clientId: order.clientId, orderId: order.id }));
    expect(t().docs.find((d) => d.id === order.id)?.status).toBe('Received');
  });
  it('cash cannot be more than the net', () => {
    const r = t().submitDoc(draft('purchase', { cash: 99999 }));
    expect(r.ok && r.value.due).toBe(0);
    expect(r.ok && r.value.cash).toBe(1000);
  });
});

describe('purchase order', () => {
  it('moves no stock and no money', () => {
    const before = item().stock;
    t().submitDoc(draft('purchase-order'));
    expect(item().stock).toBe(before);
    expect(balanceOf(useClientsStore.getState(), supplier().id)).toBe(supplier().opening);
  });
});

describe('purchase return', () => {
  it('takes the returned and damaged pieces out of stock', () => {
    const before = item().stock;
    t().submitDoc(draft('purchase-return', { lines: [line(2, 100, { damageQty: 1 })] }));
    expect(item().stock).toBe(before - 3);
  });
});

describe('sale', () => {
  const sale = (over: Partial<DocDraft> = {}) => draft('sale', { clientId: '', lines: [line(2, 100)], cash: 200, ...over });
  it('takes stock out and records the money for a customer', () => {
    const before = item().stock;
    const c = customer();
    const r = t().submitDoc(sale({ clientId: c.id, cash: 150 }));
    expect(r.ok && r.value.due).toBe(50);
    expect(item().stock).toBe(before - 2);
    expect(balanceOf(useClientsStore.getState(), c.id)).toBe(c.opening + 50);
  });
  it('a walk-in customer must pay in full', () => {
    expect(t().submitDoc(sale({ cash: 100 })).ok).toBe(false);
    expect(t().submitDoc(sale({ cash: 200 })).ok).toBe(true);
  });
  it('the account may not pass the credit limit', () => {
    const c = useClientsStore.getState().clients.find((x) => x.creditLimit === 5000)!;
    expect(t().submitDoc(sale({ clientId: c.id, lines: [line(100, 100)], cash: 0 })).ok).toBe(false);
    expect(t().submitDoc(sale({ clientId: c.id, lines: [line(10, 100)], cash: 0 })).ok).toBe(true);
  });
  it('a supplier-only client cannot buy', () => {
    expect(t().submitDoc(sale({ clientId: supplier().id })).ok).toBe(false);
  });
  it('a held sale moves nothing and can be taken back', () => {
    const before = item().stock;
    const r = t().submitDoc(sale({ hold: true, cash: 0 }));
    expect(r.ok && r.value.status).toBe('Hold');
    expect(item().stock).toBe(before);
    const id = r.ok ? r.value.id : '';
    expect(t().resumeHold(id)?.id).toBe(id);
    expect(t().docs.some((d) => d.id === id)).toBe(false);
  });
  it('a row with a negative qty (a return at the till) puts the piece back', () => {
    const before = item().stock;
    t().submitDoc(sale({ lines: [line(-1, 100)], cash: 0 }));
    expect(item().stock).toBe(before + 1);
  });
  it('delivery is marked once', () => {
    const d = t().docs.find((x) => x.kind === 'sale' && !x.delivered && x.status !== 'Hold')!;
    expect(t().markDelivered(d.id).ok).toBe(true);
    expect(t().markDelivered(d.id).ok).toBe(false);
  });
});

describe('sales return', () => {
  it('puts good pieces back on the shelf, not the damaged ones, and gives the customer credit', () => {
    const before = item().stock;
    const c = customer();
    t().submitDoc(draft('sales-return', { clientId: c.id, lines: [line(2, 100, { damageQty: 1 })], cash: 0 }));
    expect(item().stock).toBe(before + 2);
    expect(balanceOf(useClientsStore.getState(), c.id)).toBe(c.opening - 300);
  });
});
