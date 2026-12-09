import { List, Plus, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { messageOf } from '@/shared/api/http';
import { formatFixed } from '@/shared/lib/format';
import { clientsApi, type Client } from '@/features/clients';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { DocViewModal, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, RemarksBlock, tradeApi, useEntry, type Doc } from '@/features/trade';

/** A new order, or with `?edit=<id>` a saved one brought back to be changed. */
export function SalesOrderPage() {
  const editId = useSearchParams()[0].get('edit') ?? '';
  // A fresh form whenever the order being edited changes, so nothing of one is left in the next.
  return <SalesOrderForm key={editId} editId={editId} />;
}

function SalesOrderForm({ editId }: { editId: string }) {
  const navigate = useNavigate();
  const e = useEntry('sales-order');
  const [client, setClient] = useState<Client | null>(null);
  const [shown, setShown] = useState<Doc | null>(null);

  const [editing, setEditing] = useState<Doc | null>(null);

  useEffect(() => {
    if (!editId) return;
    let current = true;
    const open = async () => {
      const doc = await tradeApi.get('sales-order', editId);
      const customer = doc.clientId ? await clientsApi.get(doc.clientId) : null;
      if (!current) return;
      setEditing(doc);
      setClient(customer);
      e.load(doc);
    };
    open().catch((err) => current && toastError(messageOf(err)));
    return () => {
      current = false;
    };
  }, [editId]);

  const submit = async (show: boolean) => {
    if (editId && !editing) return;
    if (!client) return toastError('Choose a customer first.');
    const doc = await e.save({ clientId: client?.id ?? '', orderId: '', refId: '', employee: '' }, editId || undefined);
    if (!doc) return;
    setClient(null);
    if (show) setShown(doc);
    else if (editId) navigate('/sales/order-list');
  };

  const closeShown = () => {
    setShown(null);
    if (editId) navigate('/sales/order-list');
  };

  return (
    <>
      <PageHeader title={editId ? 'Edit Sales Order' : 'Sales Order Entry'} description="Take an order from a customer" brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={editing?.invoiceNo ?? e.invoiceNo} date={e.date} defaultOpen={false} />
        <PartyBlock kind="customer" client={client} onChange={setClient} required />
        <LineEntryForm kind="sales-order" fields={['stock', 'qty', 'price', 'amount']} priceFrom="sales" priceLabel="Sales Price" entry={e} />
        <LinesTable kind="sales-order" lines={e.lines} cols={['itemId', 'name', 'unit', 'qty', 'price', 'amount']} selected={e.selected} onSelect={e.setSelected} priceHeader="Sales Price" amountHeader="Total Amount" />
        <section className="card">
          <div className="card__body stack">
            <div className="grid grid--3">
              <Field label="Number of Item">{(id) => <TextInput id={id} readOnly value={String(e.totals.items)} />}</Field>
              <Field label="Qty of Item">{(id) => <TextInput id={id} readOnly value={String(e.totals.qty)} />}</Field>
              <Field label="Total Amount">{(id) => <TextInput id={id} readOnly value={formatFixed(e.totals.total)} />}</Field>
            </div>
            <RemarksBlock remarks={e.remarks} onRemarks={e.setRemarks} sendSms={e.sendSms} onSendSms={e.setSendSms} />
          </div>
        </section>
        <div className="card action-bar">
          <div className="row">
            <Button variant="teal" icon={<Printer size={16} />} onClick={() => void submit(false)}>
              Submit Order
            </Button>
            <Button variant="primary" icon={<Printer size={16} />} onClick={() => void submit(true)}>
              Save & Show
            </Button>
            <Button variant="success" icon={<Plus size={16} />} onClick={() => { e.reset(); setClient(null); navigate('/sales/order'); }}>
              New
            </Button>
            <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/sales/order-list')}>
              View
            </Button>
          </div>
        </div>
      </div>
      {shown && <DocViewModal doc={shown} onClose={closeShown} />}
    </>
  );
}
