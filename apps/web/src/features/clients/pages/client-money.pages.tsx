import { useState } from 'react';
import { formatFixed, isoDate } from '@/shared/lib/format';
import type { Collection } from '@/shared/lib/local-collection';
import { RecordForm } from '@/shared/ui/record-form';
import { dateCell, mutedCell, printLines, RecordList } from '@/shared/ui/record-list';
import { ClientPicker } from '../components/client-picker';
import { clientPayments, clientReceives, MONEY_PAY_MODES, type ClientMoney } from '../money-data';
import type { Client } from '../types';

const n = (v: unknown) => Number(v) || 0;

/** Client Payment and Client Receive are one screen: search a client, say how much and how it was paid. */
function MoneyEntry({ title, description, amountLabel, collection, prefix, listPath, noun }: { title: string; description: string; amountLabel: string; collection: Collection<ClientMoney>; prefix: string; listPath: string; noun: string }) {
  const [client, setClient] = useState<Client | null>(null);
  return (
    <RecordForm<ClientMoney>
      title={title}
      description={description}
      collection={collection}
      refPrefix={prefix}
      refKey="invoice"
      noun={noun}
      listPath={listPath}
      submitLabel="Submit"
      blank={(invoice) => ({ invoice, date: isoDate(), clientId: '', clientCode: '', clientName: '', mobile: '', payMode: 'Cash', amount: '', discount: '', remarks: '', sms: false, entry: 'Demo' })}
      onSaved={() => setClient(null)}
      lead={(_d, set) => (
        <div className="stack">
          <ClientPicker
            kind={prefix === 'CP' ? 'supplier' : 'customer'}
            label="Search Client"
            value={client}
            onChange={(c) => {
              setClient(c);
              set('clientId', c?.id ?? '');
              set('clientCode', c?.code ?? '');
              set('clientName', c?.name ?? '');
              set('mobile', c?.mobile ?? '');
            }}
          />
          <p className="muted">Balance: <b>{formatFixed(client?.balance ?? 0)}</b></p>
        </div>
      )}
      validate={(d) => (!d.clientId ? 'Search Client is required.' : n(d.amount) > 0 ? null : `${amountLabel} must be more than zero.`)}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'payMode', label: 'Pay Mode', kind: 'select', options: MONEY_PAY_MODES },
            { key: 'amount', label: amountLabel, kind: 'number' },
            { key: 'discount', label: 'Discount Amount', kind: 'number' },
            { key: 'remarks', label: 'Remarks' },
            { key: 'sms', label: 'Send SMS', kind: 'check' },
          ],
        },
      ]}
    />
  );
}

export const ClientPaymentPage = () => <MoneyEntry title="Client Payment" description="Add Client Payment Details" amountLabel="Payment Amount" collection={clientPayments} prefix="CP" listPath="/client/payment-list" noun="Payment" />;
export const ClientReceivePage = () => <MoneyEntry title="Client Receive" description="Client Receive Enty in Software" amountLabel="Receive Amount" collection={clientReceives} prefix="CR" listPath="/client/received-list" noun="Receive" />;

function MoneyList({ title, description, addLabel, addPath, collection }: { title: string; description: string; addLabel: string; addPath: string; collection: Collection<ClientMoney> }) {
  return (
    <RecordList<ClientMoney>
      title={title}
      description={description}
      collection={collection}
      addLabel={addLabel}
      addPath={addPath}
      dateOf={(m) => m.date}
      edit={false}
      remove
      textOf={(m) => `${m.clientName} ${m.invoice} ${m.mobile}`}
      printRow={(m) => printLines(m.invoice, [['Client', m.clientName], ['Amount', formatFixed(n(m.amount))], ['Discount', formatFixed(n(m.discount))], ['Date', m.date]])}
      columns={[
        { header: 'Client Name', cell: (m) => m.clientName, text: (m) => m.clientName },
        { header: 'Invoice No', cell: (m) => mutedCell(m.invoice) },
        { header: 'Date', cell: (m) => dateCell(m.date) },
        { header: 'Mobile', cell: (m) => mutedCell(m.mobile) },
        { header: 'Amount', numeric: true, cell: (m) => formatFixed(n(m.amount)) },
        { header: 'Entry', cell: (m) => mutedCell(m.entry) },
      ]}
    />
  );
}
export const ClientPaymentListPage = () => <MoneyList title="Client Payment List" description="Manage your Client Payment List" addLabel="New Payment Entry" addPath="/client/payment" collection={clientPayments} />;
export const ClientReceiveListPage = () => <MoneyList title="Client Receive List" description="Manage your Client Receive List" addLabel="New Client Receive" addPath="/client/receive" collection={clientReceives} />;
