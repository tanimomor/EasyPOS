import { List, Plus, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ClientMoneyDto } from '@easypos/shared';
import { messageOf } from '@/shared/api/http';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { toPoisha, toTaka } from '@/shared/lib/money';
import { usePaged } from '@/shared/lib/use-paged';
import { Button, ButtonLink } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { Check, Field, NumberInput, Select, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { dateCell, mutedCell } from '@/shared/ui/record-list';
import { toast, toastError } from '@/shared/ui/toast';
import { ClientPicker } from '../components/client-picker';
import { clientPaymentsApi, clientReceivesApi } from '../clients-api';
import { MONEY_PAY_MODES } from '../money-data';
import type { Client } from '../types';

type Api = typeof clientPaymentsApi;

interface Words {
  title: string;
  description: string;
  amountLabel: string;
  listPath: string;
  entryPath: string;
  kind: 'customer' | 'supplier';
  listTitle: string;
  listDescription: string;
  addLabel: string;
}

const PAYMENT: Words = { title: 'Client Payment', description: 'Add Client Payment Details', amountLabel: 'Payment Amount', listPath: '/client/payment-list', entryPath: '/client/payment', kind: 'supplier', listTitle: 'Client Payment List', listDescription: 'Manage your Client Payment List', addLabel: 'New Payment Entry' };
const RECEIVE: Words = { title: 'Client Receive', description: 'Client Receive Enty in Software', amountLabel: 'Receive Amount', listPath: '/client/received-list', entryPath: '/client/receive', kind: 'customer', listTitle: 'Client Receive List', listDescription: 'Manage your Client Receive List', addLabel: 'New Client Receive' };

/** Client Payment and Client Receive: search a client, say how much and how it was paid. The server numbers it and writes the client's account line. */
function MoneyEntry({ api, words }: { api: Api; words: Words }) {
  const navigate = useNavigate();
  const [client, setClient] = useState<Client | null>(null);
  const [date, setDate] = useState(isoDate());
  const [payMode, setPayMode] = useState('Cash');
  const [amount, setAmount] = useState<number | ''>('');
  const [discount, setDiscount] = useState<number | ''>('');
  const [remarks, setRemarks] = useState('');
  const [sms, setSms] = useState(false);
  const [invoice, setInvoice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadInvoice = () => {
    api.nextInvoice().then(setInvoice).catch((err) => toastError(messageOf(err)));
  };
  useEffect(loadInvoice, []);

  const reset = () => {
    setClient(null);
    setAmount('');
    setDiscount('');
    setRemarks('');
    setSms(false);
    setPayMode('Cash');
    loadInvoice();
  };
  const submit = async () => {
    if (busy) return;
    if (!client) return toastError('Search Client is required.');
    if (!(Number(amount) > 0)) return toastError(`${words.amountLabel} must be more than zero.`);
    setBusy(true);
    try {
      const saved = await api.create({ date, clientId: client.id, payMode: payMode as 'Cash', amount: toPoisha(Number(amount)), discount: toPoisha(Number(discount) || 0), remarks, sms });
      toast(`${saved.invoiceNo} saved for ${saved.clientName}.`);
      reset();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={words.title} description={words.description} brandTitle guide />
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Card>
          <div className="stack">
            <div className="grid grid--2">
              <Field label="Invoice No">{(id) => <TextInput id={id} readOnly value={invoice} />}</Field>
              <Field label="Date" required>{(id) => <TextInput id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
            </div>
            <ClientPicker kind={words.kind} label="Search Client" value={client} onChange={setClient} />
            <p className="muted">
              Balance: <b>{formatFixed(client?.balance ?? 0)}</b>
              {client && Number(amount) > 0 && <> · after this: <b>{formatFixed((client.balance ?? 0) + (words.kind === 'customer' ? -1 : 1) * (Number(amount) + (Number(discount) || 0)))}</b></>}
            </p>
            <div className="grid grid--3">
              <Field label="Pay Mode">{(id) => <Select id={id} value={payMode} options={MONEY_PAY_MODES.map((m) => ({ value: m, label: m }))} onChange={(e) => setPayMode(e.target.value)} />}</Field>
              <Field label={words.amountLabel}>{(id) => <NumberInput id={id} min={0} placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
              <Field label="Discount Amount">{(id) => <NumberInput id={id} min={0} placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            </div>
            <Field label="Remarks">{(id) => <TextInput id={id} value={remarks} onChange={(e) => setRemarks(e.target.value)} />}</Field>
            <Check label="Send SMS" checked={sms} onChange={(e) => setSms(e.target.checked)} />
          </div>
        </Card>
        <div className="row">
          <Button variant="primary" type="submit" disabled={busy} icon={<Save size={16} />}>
            Submit
          </Button>
          <Button variant="success" icon={<Plus size={16} />} onClick={reset}>
            New
          </Button>
          <Button variant="dark" icon={<List size={16} />} onClick={() => navigate(words.listPath)}>
            View
          </Button>
        </div>
      </form>
    </>
  );
}
export const ClientPaymentPage = () => <MoneyEntry api={clientPaymentsApi} words={PAYMENT} />;
export const ClientReceivePage = () => <MoneyEntry api={clientReceivesApi} words={RECEIVE} />;

/** The list: the server pages it and filters it by the dates and the search. */
function MoneyList({ api, words }: { api: Api; words: Words }) {
  const [range, setRange] = useState({ from: isoDate(), to: isoDate() });
  const [applied, setApplied] = useState({ from: isoDate(), to: isoDate() });
  const list = usePaged(({ page, limit, search }) => api.list({ page, limit, search, from: applied.from || undefined, to: applied.to || undefined }), [applied.from, applied.to]);
  const columns: Column<ClientMoneyDto>[] = [
    { header: '#', cell: (_m, n) => <span className="muted">{n + 1}</span> },
    { header: 'Client Name', cell: (m) => m.clientName },
    { header: 'Invoice No', cell: (m) => mutedCell(m.invoiceNo) },
    { header: 'Date', cell: (m) => dateCell(m.date) },
    { header: 'Mobile', cell: (m) => mutedCell(m.mobile) },
    { header: 'Amount', numeric: true, cell: (m) => formatFixed(toTaka(m.amount)) },
    { header: 'Entry', cell: (m) => mutedCell(m.entry) },
  ];
  return (
    <>
      <PageHeader
        title={words.listTitle}
        description={words.listDescription}
        brandTitle
        actions={
          <ButtonLink variant="primary" to={words.entryPath} icon={<Plus size={16} />}>
            {words.addLabel}
          </ButtonLink>
        }
      />
      <div className="stack">
        <Card>
          <form
            className="row"
            style={{ alignItems: 'end', flexWrap: 'wrap' }}
            onSubmit={(e) => {
              e.preventDefault();
              setApplied(range);
            }}
          >
            <Field label="From Date">{(id) => <TextInput id={id} type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />}</Field>
            <Field label="To Date">{(id) => <TextInput id={id} type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />}</Field>
            <Button variant="primary" type="submit">
              Search
            </Button>
            <Button
              onClick={() => {
                setRange({ from: '', to: '' });
                setApplied({ from: '', to: '' });
              }}
            >
              Show All
            </Button>
          </form>
        </Card>
        <DataTable
          columns={columns}
          rows={list.rows}
          rowKey={(m) => m.id}
          remote={{ page: list.page, pages: list.pages, size: list.size, search: list.search, loading: list.loading, error: list.error, onPage: list.setPage, onSize: list.setSize, onSearch: list.setSearch, onRetry: list.reload }}
        />
      </div>
    </>
  );
}
export const ClientPaymentListPage = () => <MoneyList api={clientPaymentsApi} words={PAYMENT} />;
export const ClientReceiveListPage = () => <MoneyList api={clientReceivesApi} words={RECEIVE} />;

