import { List, Plus, Printer } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { Field, Select } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { ChargesPanel, DocViewModal, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, RemarksBlock, useEntry, useTradeStore, type Doc } from '@/features/trade';

export function PurchasePage() {
  const navigate = useNavigate();
  const e = useEntry('purchase');
  const docs = useTradeStore((s) => s.docs);
  const invoiceNo = useTradeStore((s) => s.nextInvoiceNo('purchase'));
  const [clientId, setClientId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [shown, setShown] = useState<Doc | null>(null);
  const pending = docs.filter((d) => d.kind === 'purchase-order' && d.status === 'Pending');
  const order = docs.find((d) => d.id === orderId);

  /** Choosing an order brings its supplier and its rows, at the quantities that were ordered. */
  const pickOrder = (id: string) => {
    setOrderId(id);
    const o = docs.find((d) => d.id === id);
    if (!o) return;
    setClientId(o.clientId);
    e.setLines(o.lines.map((l, i) => ({ ...l, key: `o${id}-${i}` })));
    e.setSelected('');
  };

  const clear = () => {
    e.reset();
    setClientId('');
    setOrderId('');
  };
  const submit = (show: boolean) => {
    const doc = e.save({ clientId, orderId, refId: '', employee: '' });
    if (!doc) return;
    setClientId('');
    setOrderId('');
    if (show) setShown(doc);
  };

  return (
    <>
      <PageHeader title="Purchase Entry" description="Add purchased products to stock and manage inventory." brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={invoiceNo} date={e.date}>
          <Field label="Search Order Invoice">
            {(id) => <Select id={id} placeholder="Select" value={orderId} options={pending.map((d) => ({ value: d.id, label: `${d.invoiceNo} · ${d.clientName}` }))} onChange={(ev) => pickOrder(ev.target.value)} />}
          </Field>
        </InvoiceDetails>
        <PartyBlock kind="supplier" clientId={clientId} onChange={(c) => setClientId(c?.id ?? '')} quickLedgerLabel="Quick Ledger" viewDetails />
        <LineEntryForm
          kind="purchase"
          fields={['stock', 'qty', 'price', 'amount', 'billingPrice', 'billingAmount', 'rs', 'ws', 'discountItems', 'code']}
          priceFrom="purchase"
          priceLabel="Purchase Price"
          onAdd={e.add}
          onCut={e.cut}
        />
        <LinesTable kind="purchase" lines={e.lines} cols={['itemId', 'name', 'unit', 'qty', 'price', 'amount', 'billingPrice', 'billingAmount']} selected={e.selected} onSelect={e.setSelected} priceHeader="Purchase Price" />
        <section className="card">
          <div className="card__body split">
            <RemarksBlock
              remarks={e.remarks}
              onRemarks={e.setRemarks}
              sendSms={e.sendSms}
              onSendSms={e.setSendSms}
              placeholder="Add remarks for this purchase"
              multiline
              counts={
                <>
                  Order Qty: <b>{order ? order.lines.reduce((a, l) => a + l.qty, 0) : 0}</b> &nbsp; Number of Item: <b>{e.totals.items}</b> &nbsp; Total Qty: <b>{e.totals.qty}</b>
                </>
              }
            />
            <ChargesPanel entry={e} billing />
          </div>
        </section>
        <div className="card action-bar">
          <div className="row">
            <Button variant="dark" icon={<Printer size={16} />} onClick={() => submit(false)}>
              Submit
            </Button>
            <Button variant="primary" icon={<Printer size={16} />} onClick={() => submit(true)}>
              Save & Show
            </Button>
            <Button variant="success" icon={<Plus size={16} />} onClick={clear}>
              New
            </Button>
            <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/purchase/list')}>
              View
            </Button>
          </div>
        </div>
      </div>
      {shown && <DocViewModal doc={shown} onClose={() => setShown(null)} />}
    </>
  );
}
