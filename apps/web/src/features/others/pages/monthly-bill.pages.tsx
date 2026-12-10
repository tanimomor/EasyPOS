import { useState } from 'react';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { Field, NumberInput, Select } from '@/shared/ui/field';
import { AddCut, LinesForm } from '@/shared/ui/lines-form';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { dateCell, mutedCell, printLines, RecordList, statusPill } from '@/shared/ui/record-list';
import { toastError } from '@/shared/ui/toast';
import { billItems, billings, billSettings, type BillItem, type Billing, type BillSetting } from '../others-data';

const n = (v: unknown) => Number(v) || 0;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function BillItemPage() {
  return (
    <RecordForm<BillItem>
      title="Add Bill Item"
      description="Fill out details to register a bill item"
      collection={billItems}
      refKey="name"
      noun="Item"
      listPath="/others/monthly-bill/item-list"
      listLabel="View Items"
      submitLabel="Submit Item"
      print={false}
      newButton={false}
      blank={() => ({ code: `GBI${String(Date.now()).slice(-5)}`, name: '', price: 0, description: '', active: true, entry: 'Demo' })}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'code', label: 'Item Code', kind: 'readonly', required: true },
            { key: 'name', label: 'Item Name', required: true },
            { key: 'price', label: 'Price', kind: 'number', required: true },
            { key: 'description', label: 'Description' },
            { key: 'active', label: 'Active', kind: 'check' },
          ],
        },
      ]}
    />
  );
}

export function BillItemListPage() {
  return (
    <RecordList<BillItem>
      title="Bill Item List"
      description="Manage your bill items"
      collection={billItems}
      addLabel="Add Bill Item"
      addPath="/others/monthly-bill/add-item"
      placeholder="Name / Code / Description"
      textOf={(i) => `${i.name} ${i.code} ${i.description}`}
      columns={[
        { header: 'Item Name', cell: (i) => i.name, text: (i) => i.name },
        { header: 'Item Code', cell: (i) => <span className="code code--danger">{i.code}</span> },
        { header: 'Price', numeric: true, cell: (i) => n(i.price) },
        { header: 'Status', cell: (i) => (i.active ? statusPill('Active') : statusPill('Inactive', 'neutral')) },
        { header: 'Entry', cell: (i) => mutedCell(i.entry) },
      ]}
    />
  );
}

export function BillingEntryPage() {
  const items = billItems.useRows((s) => s.rows).filter((i) => i.active);
  const [itemId, setItemId] = useState('');
  const [qty, setQty] = useState<number | ''>(1);
  const [price, setPrice] = useState<number | ''>(0);
  const pick = (id: string) => {
    setItemId(id);
    const i = items.find((x) => x.id === id);
    if (i) setPrice(n(i.price));
  };
  return (
    <LinesForm<Billing>
      title="Add Billing"
      description="Create a monthly bill for a customer"
      collection={billings}
      refPrefix="GB"
      refKey="billNo"
      noun="Bill"
      listPath="/others/monthly-bill/billing-list"
      totals="count"
      priceKey="price"
      blank={(ref) => ({ billNo: ref, date: isoDate(), clientName: '', mobile: '', address: '', employee: '', remarks: '', recurring: false, discountPct: '', discountAmt: '', taxPct: '', taxAmt: '', entry: 'Demo' })}
      header={[
        {
          cols: 3,
          fields: [
            { key: 'clientName', label: 'Customer', required: true, placeholder: 'Search customer...' },
            { key: 'mobile', label: 'Mobile', kind: 'phone' },
            { key: 'address', label: 'Address' },
            { key: 'billNo', label: 'Bill No', kind: 'readonly' },
            { key: 'date', label: 'Date', kind: 'date' },
            { key: 'employee', label: 'Employee' },
          ],
        },
      ]}
      entry={(add) => (
        <div className="stack">
          <div className="grid grid--4">
            <Field label="Item">{(id) => <Select id={id} placeholder="-- Select Item --" value={itemId} options={items.map((i) => ({ value: i.id, label: `${i.code} - ${i.name}` }))} onChange={(e) => pick(e.target.value)} />}</Field>
            <Field label="Qty">{(id) => <NumberInput id={id} min={0} value={qty} onChange={(e) => setQty(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Price">{(id) => <NumberInput id={id} min={0} value={price} onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Amount">{(id) => <input id={id} className="input" readOnly value={n(qty) * n(price)} />}</Field>
          </div>
          <AddCut
            onAdd={() => {
              const item = items.find((x) => x.id === itemId);
              if (!item) return toastError('Item is required.');
              if (!(n(qty) > 0)) return toastError('Qty must be more than zero.');
              add({ billItemId: item.id, code: item.code, name: item.name, qty: n(qty), price: n(price), amount: n(qty) * n(price) });
              setItemId('');
              setQty(1);
              setPrice(0);
            }}
            onCut={() => {
              setItemId('');
              setQty(1);
              setPrice(0);
            }}
          />
        </div>
      )}
      columns={[
        { key: 'name', label: 'Item' },
        { key: 'code', label: 'Code' },
        { key: 'qty', label: 'Qty', numeric: true },
        { key: 'price', label: 'Price', numeric: true },
        { key: 'amount', label: 'Amount', numeric: true },
      ]}
      footer={[{ cols: 1, fields: [{ key: 'remarks', label: 'Remarks', kind: 'textarea' }, { key: 'recurring', label: 'Active (Recurring Monthly Bill) — auto-creates a Monthly Bill Setting row on the 1st of each month', kind: 'check' }] }]}
    />
  );
}

export function BillingListPage() {
  return (
    <RecordList<Billing>
      title="Billing List"
      description="Manage your monthly bills"
      collection={billings}
      addLabel="Add Billing"
      addPath="/others/monthly-bill"
      dateOf={(b) => b.date}
      textOf={(b) => `${b.clientName} ${b.billNo} ${b.mobile}`}
      printRow={(b) => printLines(b.billNo, [['Customer', b.clientName], ['Date', b.date], ['Net', formatFixed(b.net)]])}
      columns={[
        { header: 'Name', cell: (b) => b.clientName, text: (b) => b.clientName },
        { header: 'Date', cell: (b) => dateCell(b.date) },
        { header: 'Bill No', cell: (b) => mutedCell(b.billNo) },
        { header: 'Qty', numeric: true, cell: (b) => b.qty },
        { header: 'Total', numeric: true, cell: (b) => formatFixed(b.total) },
        { header: 'Net', numeric: true, cell: (b) => formatFixed(b.net) },
        { header: 'Recurring', cell: (b) => mutedCell(b.recurring ? 'Yes' : 'No') },
        { header: 'Entry', cell: (b) => mutedCell(b.entry) },
      ]}
    />
  );
}

export function BillSettingPage() {
  const saved = billSettings.useRows((s) => s.rows);
  const derive = (d: Draft): Draft => {
    const total = n(d.total);
    const disc = d.discountPct !== '' ? Math.round((total * n(d.discountPct)) / 100) : n(d.discountAmt);
    const tax = d.taxPct !== '' ? Math.round(((total - disc) * n(d.taxPct)) / 100) : n(d.taxAmt);
    return { ...d, discountAmt: d.discountPct !== '' ? disc : n(d.discountAmt), taxAmt: d.taxPct !== '' ? tax : n(d.taxAmt), net: Math.max(0, total - disc + tax) };
  };
  return (
    <RecordForm<BillSetting>
      title="Monthly Bill Setting"
      description="Set or review each customer's monthly bill"
      guide={false}
      collection={billSettings}
      refKey="customer"
      noun="Monthly bill for"
      listPath="/others/monthly-bill/billing-list"
      listLabel="View"
      print={false}
      newButton={false}
      derive={derive}
      blank={() => ({ date: isoDate(), month: MONTHS[new Date().getMonth()]!, customer: '', total: 0, discountPct: 0, discountAmt: 0, taxPct: 0, taxAmt: 0, net: 0 })}
      aside={
        <section className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Month</th>
                  <th className="num">Net Total</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {saved.length === 0 && (
                  <tr>
                    <td colSpan={4} className="table__empty">
                      No monthly bill yet.
                    </td>
                  </tr>
                )}
                {saved.map((s) => (
                  <tr key={s.id}>
                    <td>{s.customer}</td>
                    <td>{s.month}</td>
                    <td className="num">{s.net}</td>
                    <td>{s.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      }
      sections={[
        {
          cols: 2,
          fields: [
            { key: 'date', label: 'Date', kind: 'date' },
            { key: 'month', label: 'Month', kind: 'select', required: true, options: MONTHS },
            { key: 'customer', label: 'Customer', required: true, placeholder: 'Search customer...' },
            { key: 'total', label: 'Total Bill Amount', kind: 'number' },
            { key: 'discountPct', label: 'Discount %', kind: 'number' },
            { key: 'discountAmt', label: 'Discount Amount', kind: 'number' },
            { key: 'taxPct', label: 'Tax %', kind: 'number' },
            { key: 'taxAmt', label: 'Tax Amount', kind: 'number' },
            { key: 'net', label: 'Net Total', kind: 'readonly' },
          ],
        },
      ]}
    />
  );
}

