import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { totalsOf } from '../calc';
import { tradeApi } from '../trade-api';
import type { DocDraft, Line } from '../types';

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
});
afterEach(() => vi.unstubAllGlobals());

const line = (qty: number, price = 100, extra: Partial<Line> = {}): Line => ({
  key: 'k', itemId: api.products.find((p) => p.code === 'I126183')!.id, code: 'I126183', name: 'T Shirt Polo', unit: 'Pcs', category: 'Shirt',
  qty, damageQty: 0, price, discount: 0, billingPrice: price, rsPrice: 150, wsPrice: 120, note: '', ...extra,
});
const draft = (over: Partial<DocDraft> = {}): DocDraft => ({ kind: 'sale', clientId: '', lines: [line(2, 10.55)], remarks: '', transport: 0, others: 0, discount: 0, cash: 21.1, orderId: '', refId: '', employee: '', ...over });

describe('totals on the screen', () => {
  it('adds transport and other charges and takes the discount off', () => {
    expect(totalsOf('purchase', [line(10, 100)], { transport: 50, others: 25, discount: 75, cash: 400 })).toMatchObject({ total: 1000, net: 1000, due: 600 });
  });
  it('a return counts the damaged pieces too', () => {
    expect(totalsOf('purchase-return', [line(2, 100, { damageQty: 1 })], { transport: 0, others: 0, discount: 0, cash: 0 }).total).toBe(300);
  });
  it('a sale takes the per-piece discount off the price', () => {
    expect(totalsOf('sale', [line(3, 100, { discount: 10 })], { transport: 0, others: 0, discount: 0, cash: 0 }).total).toBe(270);
  });
});

describe('what is sent to the server', () => {
  const sent = () => api.calls.find((c) => c.method === 'POST')!;

  it('sends money as whole poisha and reads it back as taka', async () => {
    const doc = await tradeApi.create(draft());
    expect(sent().path).toBe('/sales');
    expect(sent().body).toMatchObject({ kind: 'sale', clientId: null, cash: 2110, lines: [{ qty: 2, price: 1055, retailPrice: 15000 }] });
    expect(doc).toMatchObject({ net: 21.1, due: 0 });
  });

  it('sends a purchase to the purchase API, without the sale-only fields', async () => {
    const supplier = api.trade.clients.find((c) => c.type === 'supplier')!;
    await tradeApi.create(draft({ kind: 'purchase', clientId: supplier.id }));
    expect(sent().path).toBe('/purchases');
    expect(sent().body).not.toHaveProperty('hold');
  });
});
