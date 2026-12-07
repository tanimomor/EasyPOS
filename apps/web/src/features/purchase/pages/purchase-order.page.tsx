import { List, Plus, Printer } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatFixed } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, RemarksBlock, useEntry, useTradeStore, DocViewModal, type Doc } from '@/features/trade';

export function PurchaseOrderPage() {
  const navigate = useNavigate();
  const e = useEntry('purchase-order');
  const [clientId, setClientId] = useState('');
  const [shown, setShown] = useState<Doc | null>(null);
  const invoiceNo = useTradeStore((s) => s.nextInvoiceNo('purchase-order'));
  const extra = { clientId, orderId: '', refId: '', employee: '' };

  const submit = (show: boolean) => {
    const doc = e.save(extra);
    if (!doc) return;
    setClientId('');
    if (show) setShown(doc);
  };

  return (
    <>
      <PageHeader title="Purchase Order Entry" description="Add products in stock" brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={invoiceNo} date={e.date} defaultOpen={false} />
        <PartyBlock kind="supplier" clientId={clientId} onChange={(c) => setClientId(c?.id ?? '')} />
        <LineEntryForm kind="purchase-order" fields={['qty', 'price']} priceFrom="purchase" priceLabel="Purchase Price" onAdd={e.add} onCut={e.cut} />
        <LinesTable kind="purchase-order" lines={e.lines} cols={['itemId', 'name', 'unit', 'qty', 'price', 'amount']} selected={e.selected} onSelect={e.setSelected} priceHeader="Purchase Price" amountHeader="Total Amount" />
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
            <Button variant="dark" icon={<Printer size={16} />} onClick={() => submit(false)}>
              Submit Order
            </Button>
            <Button variant="primary" icon={<Printer size={16} />} onClick={() => submit(true)}>
              Save & Show
            </Button>
            <Button variant="success" icon={<Plus size={16} />} onClick={() => { e.reset(); setClientId(''); }}>
              New
            </Button>
            <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/purchase/order-list')}>
              View
            </Button>
          </div>
        </div>
      </div>
      {shown && <DocViewModal doc={shown} onClose={() => setShown(null)} />}
    </>
  );
}
