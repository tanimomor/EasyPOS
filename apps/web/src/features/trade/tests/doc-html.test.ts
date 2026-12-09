import { describe, expect, it } from 'vitest';
import { amountInWords } from '@/shared/lib/amount-words';
import { docHtml } from '../doc-html';
import type { Doc } from '../types';

describe('amountInWords', () => {
  it('counts in lakh and crore', () => {
    expect(amountInWords(0)).toBe('Zero Taka Only');
    expect(amountInWords(1140)).toBe('One Thousand One Hundred Forty Taka Only');
    expect(amountInWords(12_345_678.5)).toBe('One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Taka and Fifty Poisha Only');
  });
});

describe('docHtml', () => {
  const line = { key: '1', itemId: 'i', code: '00010A', name: 'Super 4T <1L>', unit: 'Bottle', category: '', qty: 2, damageQty: 0, price: 570, discount: 0, billingPrice: 0, rsPrice: 0, wsPrice: 0, note: '' };
  const order = { id: 'd', kind: 'sales-order', invoiceNo: 'SO-1', date: '2026-12-09', clientCode: 'C-1', clientName: 'Asif', address: '', mobile: '', lines: [line], remarks: '', total: 1140, net: 1140, entry: 'Demo' } as unknown as Doc;

  it('writes a sales order the way the invoice shows it, with every value escaped', () => {
    const page = document.createElement('div');
    page.innerHTML = docHtml(order);
    for (const text of ['Sales Order Invoice', 'Customer Name:', 'Asif', '09 Dec 2026', '(00010A) Super 4T <1L>', 'One Thousand One Hundred Forty Taka Only', 'Ordered By']) {
      expect(page.textContent).toContain(text);
    }
    expect(page.textContent).not.toContain('Address:');
  });
});
