import { List, Plus, Printer } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatFixed } from '@/shared/lib/format';
import type { Client } from '@/features/clients';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { DocViewModal, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, RemarksBlock, useEntry, type Doc } from '@/features/trade';

export function SalesOrderPage() {
  const navigate = useNavigate();
  const e = useEntry('sales-order');
  const [client, setClient] = useState<Client | null>(null);
  const [shown, setShown] = useState<Doc | null>(null);

  const submit = async (show: boolean) => {
    const doc = await e.save({ clientId: client?.id ?? '', orderId: '', refId: '', employee: '' });
    if (!doc) return;
    setClient(null);
    if (show) setShown(doc);
  };

  return (
    <>
      <PageHeader title="Sales Order Entry" description="Take an order from a customer" brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={e.invoiceNo} date={e.date} defaultOpen={false} />
        <PartyBlock kind="customer" client={client} onChange={setClient} />
        <LineEntryForm kind="sales-order" fields={['stock', 'qty', 'price', 'amount']} priceFrom="sales" priceLabel="Sales Price" onAdd={e.add} onCut={e.cut} />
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
            <Button variant="dark" icon={<Printer size={16} />} onClick={() => void submit(false)}>
              Submit Order
            </Button>
            <Button variant="primary" icon={<Printer size={16} />} onClick={() => void submit(true)}>
              Save & Show
            </Button>
            <Button variant="success" icon={<Plus size={16} />} onClick={() => { e.reset(); setClient(null); }}>
              New
            </Button>
            <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/sales/order-list')}>
              View
            </Button>
          </div>
        </div>
      </div>
      {shown && <DocViewModal doc={shown} onClose={() => setShown(null)} />}
    </>
  );
}
