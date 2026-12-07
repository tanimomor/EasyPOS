import { List, Plus, Printer, Save } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { Field, Select } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { clientsApi, type Client } from '@/features/clients';
import { messageOf } from '@/shared/api/http';
import { ChargesPanel, DocViewModal, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, printDoc, RemarksBlock, useDocs, useEntry, type Doc } from '@/features/trade';

export function PurchaseReturnPage() {
  const navigate = useNavigate();
  const e = useEntry('purchase-return');
  const [client, setClient] = useState<Client | null>(null);
  const [refId, setRefId] = useState('');
  const [shown, setShown] = useState<Doc | null>(null);
  const purchases = useDocs('purchase', undefined, e.version);

  const clear = () => {
    e.reset();
    setClient(null);
    setRefId('');
  };
  const submit = async () => {
    if (!client && e.lines.length > 0) return toastError('Choose the supplier first.');
    if (await e.save({ clientId: client?.id ?? '', orderId: '', refId, employee: '' })) {
      setClient(null);
      setRefId('');
    }
  };
  /** Print what is on the screen, as it will be saved. */
  const print = () => {
    if (e.lines.length === 0) return toastError('Add at least one item to the list first.');
    const t = e.totals;
    printDoc(
      { id: 'draft', kind: 'purchase-return', invoiceNo: e.invoiceNo, date: e.date, time: '', clientId: client?.id ?? '', clientCode: client?.code ?? '', clientName: client?.name ?? '', address: '', mobile: '', lines: e.lines, remarks: e.remarks,
        transport: e.transport, others: e.others, discount: e.discount, cash: e.cash, total: t.total, billingTotal: t.billingTotal, net: t.net, due: t.due,
        status: 'Draft', entry: '', orderId: '', orderQty: 0, refId, employee: '', payMode: 'Cash', delivered: false },
      toastError,
    );
  };

  return (
    <>
      <PageHeader title="Purchase Return" description="Process returned products back to the supplier." brandTitle guide />
      <div className="stack">
        <InvoiceDetails invoiceNo={e.invoiceNo} date={e.date} defaultOpen={false}>
          <Field label="Search Purchase Invoice">
            {(id) => (
              <Select
                id={id}
                placeholder="Select"
                value={refId}
                options={purchases.map((d) => ({ value: d.id, label: `${d.invoiceNo} · ${d.clientName}` }))}
                onChange={(ev) => {
                  setRefId(ev.target.value);
                  const p = purchases.find((d) => d.id === ev.target.value);
                  if (p) clientsApi.get(p.clientId).then(setClient).catch((err) => toastError(messageOf(err)));
                }}
              />
            )}
          </Field>
        </InvoiceDetails>
        <PartyBlock kind="supplier" client={client}
          onChange={(c) => {
            setClient(c);
            setRefId('');
          }} />
        <LineEntryForm kind="purchase-return" fields={['stock', 'qty', 'damage', 'price', 'amount']} priceFrom="purchase" priceLabel="Purchase Price" onAdd={e.add} onCut={e.cut} />
        <LinesTable kind="purchase-return" lines={e.lines} cols={['itemId', 'name', 'unit', 'qty', 'damage', 'price', 'amount']} selected={e.selected} onSelect={e.setSelected} priceHeader="Purchase Price" amountHeader="Total Amount" />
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
            <ChargesPanel entry={e} />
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
          <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/purchase/returned-list')}>
            View
          </Button>
        </div>
      </div>
      {shown && <DocViewModal doc={shown} onClose={() => setShown(null)} />}
    </>
  );
}
