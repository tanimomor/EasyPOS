import { Eye, List, Plus, Printer, Save } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClientsStore } from '@/features/clients';
import { Button } from '@/shared/ui/button';
import { Field, Select } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { ChargesPanel, DocViewModal, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, printDoc, RemarksBlock, useEntry, useTradeStore, type Doc } from '@/features/trade';

export function SalesReturnPage() {
  const navigate = useNavigate();
  const e = useEntry('sales-return');
  const docs = useTradeStore((s) => s.docs);
  const invoiceNo = useTradeStore((s) => s.nextInvoiceNo('sales-return'));
  const [clientId, setClientId] = useState('');
  const [refId, setRefId] = useState('');
  const [shown, setShown] = useState<Doc | null>(null);
  const sales = docs.filter((d) => d.kind === 'sale' && d.status !== 'Hold');
  const clientName = useClientsStore((s) => s.clients.find((c) => c.id === clientId)?.name ?? 'Cash');
  const picked = docs.find((d) => d.id === refId);

  const clear = () => {
    e.reset();
    setClientId('');
    setRefId('');
  };
  const submit = () => {
    if (e.save({ clientId, orderId: '', refId, employee: '' })) {
      setClientId('');
      setRefId('');
    }
  };
  const print = () => {
    if (e.lines.length === 0) return toastError('Add at least one item to the list first.');
    const t = e.totals;
    printDoc(
      { id: 'draft', kind: 'sales-return', invoiceNo, date: e.date, time: '', clientId, clientName, address: '', mobile: '', lines: e.lines, remarks: e.remarks, transport: e.transport, others: e.others,
        discountPct: e.discountPct, discount: e.discount, cash: e.cash, total: t.total, billingTotal: t.billingTotal, net: t.net, due: t.due, status: 'Draft', entry: 'Demo', orderId: '', refId,
        employee: '', payMode: 'Cash', delivered: false },
      toastError,
    );
  };

  return (
    <>
      <PageHeader title="Sales Return" description="Take back sold items from a customer." brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={invoiceNo} date={e.date}>
          <Field label="Search Sales Invoice">
            {(id) => (
              <div className="input-group">
                <Select
                  id={id}
                  placeholder="Select"
                  value={refId}
                  options={sales.map((d) => ({ value: d.id, label: `${d.invoiceNo} · ${d.clientName}` }))}
                  onChange={(ev) => {
                    setRefId(ev.target.value);
                    const s = sales.find((d) => d.id === ev.target.value);
                    if (s) setClientId(s.clientId);
                  }}
                />
                <Button variant="brand-outline" icon={<Eye size={16} />} aria-label="View the chosen invoice" onClick={() => (picked ? setShown(picked) : toastError('Choose a sales invoice first.'))} />
              </div>
            )}
          </Field>
        </InvoiceDetails>
        <PartyBlock kind="customer" clientId={clientId} onChange={(c) => setClientId(c?.id ?? '')} />
        <LineEntryForm kind="sales-return" fields={['stock', 'qty', 'damage', 'price', 'amount']} priceFrom="sales" priceLabel="Sales Price" onAdd={e.add} onCut={e.cut} />
        <LinesTable kind="sales-return" lines={e.lines} cols={['itemId', 'name', 'unit', 'qty', 'damage', 'price', 'amount']} selected={e.selected} onSelect={e.setSelected} priceHeader="Sales Price" amountHeader="Total Amount" />
        <section className="card">
          <div className="card__body split">
            <RemarksBlock
              remarks={e.remarks}
              onRemarks={e.setRemarks}
              sendSms={e.sendSms}
              onSendSms={e.setSendSms}
              placeholder="Add remarks for this return"
              multiline
              counts={
                <>
                  Number of Item: <b>{e.totals.items}</b> &nbsp; Total Qty: <b>{e.totals.qty + e.totals.damage}</b>
                </>
              }
            />
            <ChargesPanel entry={e} discountLabel="Discount (%)" />
          </div>
        </section>
        <div className="row">
          <Button variant="primary" icon={<Save size={16} />} onClick={submit}>
            Submit Return
          </Button>
          <Button variant="dark" icon={<Printer size={16} />} onClick={print}>
            Print
          </Button>
          <Button variant="success" icon={<Plus size={16} />} onClick={clear}>
            New
          </Button>
          <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/sales/returned-list')}>
            View
          </Button>
        </div>
      </div>
      {shown && <DocViewModal doc={shown} onClose={() => setShown(null)} />}
    </>
  );
}
