import { Eye, List, Plus, Printer, Save } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clientsApi, type Client } from '@/features/clients';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Field, Select } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { ChargesPanel, DocViewModal, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, printDoc, RemarksBlock, useDocs, useEntry, type Doc } from '@/features/trade';

export function SalesReturnPage() {
  const navigate = useNavigate();
  const e = useEntry('sales-return');
  const [client, setClient] = useState<Client | null>(null);
  const [refId, setRefId] = useState('');
  const [shown, setShown] = useState<Doc | null>(null);
  const sales = useDocs('sale', undefined, e.version);
  const picked = sales.find((d) => d.id === refId);

  const clear = () => {
    e.reset();
    setClient(null);
    setRefId('');
  };
  const submit = async () => {
    if (await e.save({ clientId: client?.id ?? '', orderId: '', refId, employee: '' })) {
      setClient(null);
      setRefId('');
    }
  };
  const print = () => {
    if (e.lines.length === 0) return toastError('Add at least one item to the list first.');
    const t = e.totals;
    printDoc(
      { id: 'draft', kind: 'sales-return', invoiceNo: e.invoiceNo, date: e.date, time: '', clientId: client?.id ?? '', clientCode: client?.code ?? '', clientName: client?.name ?? 'Cash', address: '', mobile: '', lines: e.lines, remarks: e.remarks, transport: e.transport, others: e.others,
        discount: e.discount, cash: e.cash, total: t.total, billingTotal: t.billingTotal, net: t.net, due: t.due, status: 'Draft', entry: '', orderId: '', orderQty: 0, refId,
        employee: '', payMode: 'Cash', delivered: false },
      toastError,
    );
  };

  return (
    <>
      <PageHeader title="Sales Return" description="Take back sold items from a customer." brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={e.invoiceNo} date={e.date}>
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
                    if (!s?.clientId) setClient(null);
                    else clientsApi.get(s.clientId).then(setClient).catch((err) => toastError(messageOf(err)));
                  }}
                />
                <Button variant="brand-outline" icon={<Eye size={16} />} aria-label="View the chosen invoice" onClick={() => (picked ? setShown(picked) : toastError('Choose a sales invoice first.'))} />
              </div>
            )}
          </Field>
        </InvoiceDetails>
        <PartyBlock kind="customer" client={client}
          onChange={(c) => {
            setClient(c);
            setRefId('');
          }} />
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
          <Button variant="primary" icon={<Save size={16} />} onClick={() => void submit()}>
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
