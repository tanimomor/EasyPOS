import { List, Plus, Printer } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clientsApi, type Client } from '@/features/clients';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { toastError } from '@/shared/ui/toast';
import { Field, Select } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { ChargesPanel, DocViewModal, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, RemarksBlock, useDocs, useEntry, type Doc } from '@/features/trade';

export function PurchasePage() {
  const navigate = useNavigate();
  const e = useEntry('purchase');
  const [client, setClient] = useState<Client | null>(null);
  const [orderId, setOrderId] = useState('');
  const [shown, setShown] = useState<Doc | null>(null);
  const pending = useDocs('purchase-order', 'Pending', e.version);
  const order = pending.find((d) => d.id === orderId);

  /** Choosing an order brings its supplier and its rows, at the quantities that were ordered. */
  const pickOrder = (id: string) => {
    setOrderId(id);
    const o = pending.find((d) => d.id === id);
    if (!o) return;
    clientsApi.get(o.clientId).then(setClient).catch((err) => toastError(messageOf(err)));
    // An order does not change what the item sells for, so those two prices are left for the item to keep.
    e.setLines(o.lines.map((l, i) => ({ ...l, key: `o${id}-${i}`, rsPrice: 0, wsPrice: 0 })));
    e.setSelected('');
  };

  const clear = () => {
    e.reset();
    setClient(null);
    setOrderId('');
  };
  const submit = async (show: boolean) => {
    if (!client && e.lines.length > 0) return toastError('Choose the supplier first.');
    const doc = await e.save({ clientId: client?.id ?? '', orderId, refId: '', employee: '' });
    if (!doc) return;
    setClient(null);
    setOrderId('');
    if (show) setShown(doc);
  };

  return (
    <>
      <PageHeader title="Purchase Entry" description="Add purchased products to stock and manage inventory." brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={e.invoiceNo} date={e.date}>
          <Field label="Search Order Invoice">
            {(id) => <Select id={id} placeholder="Select" value={orderId} options={pending.map((d) => ({ value: d.id, label: `${d.invoiceNo} · ${d.clientName}` }))} onChange={(ev) => pickOrder(ev.target.value)} />}
          </Field>
        </InvoiceDetails>
        <PartyBlock kind="supplier" client={client}
          onChange={(c) => {
            setClient(c);
            setOrderId('');
          }} quickLedgerLabel="Quick Ledger" viewDetails />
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
            <Button variant="dark" icon={<Printer size={16} />} onClick={() => void submit(false)}>
              Submit
            </Button>
            <Button variant="primary" icon={<Printer size={16} />} onClick={() => void submit(true)}>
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
