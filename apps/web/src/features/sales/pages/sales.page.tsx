import { List, Plus, Printer, RotateCcw, Smartphone, Pause } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clientsApi, type Client } from '@/features/clients';
import { productsApi } from '@/features/items';
import { imeisApi } from '@/features/items/items-api';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Check, Field, Select } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toast, toastError } from '@/shared/ui/toast';
import { sum } from '@/features/trade/calc';
import { ChargesPanel, DocViewModal, EmployeePick, HoldList, InvoiceDetails, LineEntryForm, LinesTable, PartyBlock, printDoc, RemarksBlock, useDocs, useEntry, type Doc, type EntryApi } from '@/features/trade';

/** Sales Entry: the full invoice, with retail or wholesale prices, IMEI search, discounts and what is left to pay. */
export function SalesPage() {
  const navigate = useNavigate();
  const e = useEntry('sale');
  const [client, setClient] = useState<Client | null>(null);
  const [employee, setEmployee] = useState('');
  const [orderId, setOrderId] = useState('');
  const [complete, setComplete] = useState(false);
  const [wholesale, setWholesale] = useState(false);
  const [returning, setReturning] = useState(false);
  const [additional, setAdditional] = useState(false);
  const [imei, setImei] = useState('');
  const [shown, setShown] = useState<Doc | null>(null);
  const api = useRef<EntryApi | null>(null);
  const pending = useDocs('sales-order', 'Pending', e.version);
  const order = pending.find((d) => d.id === orderId);
  const loadClient = (id: string) => {
    if (!id) return setClient(null);
    clientsApi.get(id).then(setClient).catch((err) => toastError(messageOf(err)));
  };

  const pickOrder = (id: string) => {
    setOrderId(id);
    const o = pending.find((d) => d.id === id);
    if (!o) return;
    loadClient(o.clientId);
    e.setLines(o.lines.map((l, i) => ({ ...l, key: `o${id}-${i}` })));
    e.setSelected('');
  };

  /** A serial number finds its item; one that was already sold cannot be sold again. */
  const findImei = async () => {
    const serial = imei.trim();
    if (!serial) return;
    try {
      const found = await imeisApi.list({ page: 1, limit: 20, search: serial });
      const rec = found.items.find((r) => r.serial === serial);
      if (!rec) return toastError(`No IMEI ${serial} is in stock records.`);
      if (rec.isUsed && !returning) return toastError(`IMEI ${serial} is already sold.`);
      const item = await productsApi.byCode(rec.itemCode);
      if (!item) return toastError(`The item ${rec.itemCode} of this IMEI was not found.`);
      api.current?.choose(item, 'scan');
      setImei('');
    } catch (err) {
      toastError(messageOf(err));
    }
  };

  const clear = () => {
    e.reset();
    setClient(null);
    setEmployee('');
    setOrderId('');
    setComplete(false);
    setReturning(false);
    setImei('');
  };
  const finish = async (hold = false) => {
    // A parked sale may wait for its customer; a finished one needs it.
    if (!hold && !client) {
      toastError('Choose a customer first.');
      return null;
    }
    const doc = await e.save({ clientId: client?.id ?? '', orderId: complete ? orderId : '', refId: '', employee, hold });
    if (doc) {
      setClient(null);
      setEmployee('');
      setOrderId('');
      setComplete(false);
    }
    return doc;
  };
  const rowDiscount = sum(e.lines.map((l) => l.qty * l.discount));

  return (
    <>
      <PageHeader
        title="Sales Entry"
        description="Record and manage all sales transactions efficiently."
        brandTitle
        breadcrumb={[{ label: 'Dashboard', to: '/sales/dashboard' }, { label: 'Sales Entry' }]}
        guide
      />
      <div className="stack">
        <InvoiceDetails invoiceNo={e.invoiceNo} date={e.date} defaultOpen={false}>
          <Field label="Search Order Invoice">
            {(id) => <Select id={id} placeholder="Select" value={orderId} options={pending.map((d) => ({ value: d.id, label: `${d.invoiceNo} · ${d.clientName}` }))} onChange={(ev) => pickOrder(ev.target.value)} />}
          </Field>
        </InvoiceDetails>
        <PartyBlock kind="customer" client={client}
          onChange={(c) => {
            setClient(c);
            setOrderId('');
          }} quickLedgerLabel="Quick Ledger" custom creditLimit required />
        <section className="card">
          <div className="card__body sales__modebar">
            <div className="seg" role="group" aria-label="Price list">
              <button type="button" aria-pressed={!wholesale} onClick={() => setWholesale(false)}>
                Retail Price
              </button>
              <button type="button" aria-pressed={wholesale} onClick={() => setWholesale(true)}>
                Wholesale Price
              </button>
            </div>
            <Field label="Search IMEI" className="sales__imei">
              {(id) => (
                <div className="input-group">
                  <input id={id} className="input" placeholder="Scan IMEI here" value={imei} onChange={(ev) => setImei(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && void findImei()} />
                  <Button icon={<Smartphone size={16} />} aria-label="Find the IMEI" onClick={() => void findImei()} />
                </div>
              )}
            </Field>
            <Button variant={returning ? 'primary' : 'soft'} aria-pressed={returning} icon={<RotateCcw size={16} />} onClick={() => setReturning(!returning)}>
              Return
            </Button>
          </div>
        </section>
        <LineEntryForm
          kind="sale"
          fields={['stock', 'qty', 'price', 'disc', 'amount', 'note']}
          priceFrom={wholesale ? 'wholesale' : 'sales'}
          priceLabel="Price"
          returnMode={returning}
          apiRef={api}
          entry={e}
        />
        <LinesTable kind="sale" lines={e.lines} cols={['itemId', 'name', 'unit', 'qty', 'price', 'discount', 'afterDis', 'amount']} selected={e.selected} onSelect={e.setSelected} priceHeader="Price" />
        <section className="card">
          <div className="card__body split">
            <div className="stack">
              <RemarksBlock
                remarks={e.remarks}
                onRemarks={e.setRemarks}
                sendSms={e.sendSms}
                onSendSms={e.setSendSms}
                placeholder="Add remarks for this sale"
                multiline
                counts={
                  <>
                    Order Qty: <b>{order ? order.lines.reduce((a, l) => a + l.qty, 0) : 0}</b> &nbsp; Sales Item: <b>{e.totals.items}</b> &nbsp; Sales Qty: <b>{e.totals.qty}</b>
                  </>
                }
              >
                <Check label="Complete Order (Billed)" checked={complete} onChange={(ev) => setComplete(ev.target.checked)} />
              </RemarksBlock>
              <EmployeePick value={employee} onChange={setEmployee} />
            </div>
            <ChargesPanel entry={e} rowDiscount={rowDiscount} additional={{ open: additional, onToggle: () => setAdditional(!additional) }} points />
          </div>
        </section>
        <div className="card action-bar">
          <div className="row">
            <Button variant="success" icon={<Printer size={16} />} onClick={() => void finish().then((d) => d && printDoc(d, toastError))}>
              Save & Print
            </Button>
            <Button variant="teal" icon={<Printer size={16} />} onClick={() => void finish()}>
              Submit
            </Button>
            <Button variant="primary" icon={<Printer size={16} />} onClick={() => void finish().then((d) => d && setShown(d))}>
              Save & Show
            </Button>
            <Button variant="success" icon={<Plus size={16} />} onClick={clear}>
              New
            </Button>
            <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/sales/list')}>
              View
            </Button>
          </div>
          <Button variant="violet" icon={<Pause size={16} />} onClick={() => void finish(true)}>
            Hold
          </Button>
        </div>
        <HoldList
          version={e.version}
          onResume={(d) => {
            clear();
            e.load(d);
            loadClient(d.clientId);
            setEmployee(d.employee);
            toast(`${d.invoiceNo} is back on the screen.`);
          }}
        />
      </div>
      {shown && <DocViewModal doc={shown} onClose={() => setShown(null)} />}
    </>
  );
}
