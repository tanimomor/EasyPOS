import { isoDate, formatFixed } from '@/shared/lib/format';
import type { Collection } from '@/shared/lib/local-collection';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { dateCell, mutedCell, printLines, RecordList } from '@/shared/ui/record-list';
import { BANK_PAY_MODES, CHARGE_TYPES, bankBalance, bankCharges, bankPayments, bankReceives, banks, type BankMove } from '../bank-data';

const blankMove = (invoice: string): Omit<BankMove, 'id'> => ({ invoice, date: isoDate(), bankId: '', bankName: '', accountNo: '', address: '', payMode: 'Cash', amount: '', remarks: '', chargeType: '', entry: 'Demo' });

/** Bank Payment and Bank Receive differ only in the word and the collection. */
function MoveEntry({ title, noun, amountLabel, collection, prefix, listPath }: { title: string; noun: string; amountLabel: string; collection: Collection<BankMove>; prefix: string; listPath: string }) {
  const list = banks.useRows((s) => s.rows).filter((b) => b.active);
  const receives = bankReceives.useRows((s) => s.rows);
  const payments = bankPayments.useRows((s) => s.rows);
  const charges = bankCharges.useRows((s) => s.rows);
  const derive = (d: Draft): Draft => {
    const b = list.find((x) => x.id === d.bankId);
    return b ? { ...d, bankName: b.accountName, accountNo: b.accountNo, address: b.address } : { ...d, bankName: '', accountNo: '', address: '' };
  };
  return (
    <RecordForm<BankMove>
      title={title}
      description={`Add ${title} Details`}
      collection={collection}
      refPrefix={prefix}
      refKey="invoice"
      noun={noun}
      listPath={listPath}
      derive={derive}
      blank={blankMove}
      validate={(d) => (Number(d.amount) > 0 ? null : `${amountLabel} must be more than zero.`)}
      sections={(d) => {
        const b = list.find((x) => x.id === d.bankId);
        return [
          {
            cols: 2,
            fields: [
              { key: 'bankId', label: 'Search', kind: 'select', required: true, options: list.map((x) => ({ value: x.id, label: `${x.accountName} (${x.accountNo})` })), hint: `Current Balance: ${b ? formatFixed(bankBalance(b, receives, payments, charges)) : '0.00'}` },
            ],
          },
          {
            cols: 2,
            fields: [
              { key: 'payMode', label: 'Pay Mode', kind: 'select', options: BANK_PAY_MODES },
              { key: 'amount', label: amountLabel, kind: 'number', required: true },
              { key: 'remarks', label: 'Remarks' },
            ],
          },
        ];
      }}
    />
  );
}

export const BankPaymentPage = () => <MoveEntry title="Bank Payment" noun="Payment" amountLabel="Payment Amount" collection={bankPayments} prefix="BP" listPath="/bank/payment-list" />;
export const BankReceivePage = () => <MoveEntry title="Bank Receive" noun="Receive" amountLabel="Receive Amount" collection={bankReceives} prefix="BR" listPath="/bank/received-list" />;

function MoveList({ title, description, addLabel, addPath, collection }: { title: string; description: string; addLabel: string; addPath: string; collection: Collection<BankMove> }) {
  return (
    <RecordList<BankMove>
      title={title}
      description={description}
      collection={collection}
      addLabel={addLabel}
      addPath={addPath}
      dateOf={(m) => m.date}
      textOf={(m) => `${m.bankName} ${m.accountNo} ${m.invoice} ${m.address}`}
      printRow={(m) => printLines(m.invoice, [['Bank', m.bankName], ['Amount', formatFixed(Number(m.amount))], ['Date', m.date]])}
      columns={[
        { header: 'Bank Account', cell: (m) => mutedCell(m.accountNo) },
        { header: 'Bank Name', cell: (m) => m.bankName, text: (m) => m.bankName },
        { header: 'Address', cell: (m) => mutedCell(m.address) },
        { header: 'Amount', numeric: true, cell: (m) => formatFixed(Number(m.amount)) },
        { header: 'Invoice No', cell: (m) => mutedCell(m.invoice) },
        { header: 'Entry', cell: (m) => mutedCell(m.entry) },
      ]}
    />
  );
}
export const BankPaymentListPage = () => <MoveList title="Bank Payment List" description="Manage your Bank Payment List" addLabel="New Payment Entry" addPath="/bank/payment" collection={bankPayments} />;
export const BankReceiveListPage = () => <MoveList title="Bank Received List" description="Manage your Bank Received List" addLabel="New Receive Entry" addPath="/bank/receive" collection={bankReceives} />;

export function BankChargePage() {
  const list = banks.useRows((s) => s.rows).filter((b) => b.active);
  return (
    <RecordForm<BankMove>
      title="Bank Charge"
      description="Record a bank-levied fee (annual fee, SMS charge, excise duty, etc.)"
      brandTitle={false}
      guide={false}
      collection={bankCharges}
      refPrefix="BC"
      refKey="invoice"
      noun="Charge"
      listPath="/bank/charge-list"
      listLabel="List"
      print={false}
      submitLabel="Save"
      blank={blankMove}
      derive={(d) => {
        const b = list.find((x) => x.id === d.bankId);
        return { ...d, bankName: b?.accountName ?? '', accountNo: b?.accountNo ?? '' };
      }}
      validate={(d) => (Number(d.amount) > 0 ? null : 'Amount must be more than zero.')}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'date', label: 'Date', kind: 'date', required: true },
            { key: 'bankId', label: 'Bank Account', kind: 'select', required: true, options: list.map((x) => ({ value: x.id, label: `${x.accountName} (${x.accountNo})` })) },
            { key: 'chargeType', label: 'Charge Type', kind: 'select', required: true, options: CHARGE_TYPES },
            { key: 'amount', label: 'Amount', kind: 'number', required: true },
            { key: 'remarks', label: 'Note', placeholder: 'Optional remarks' },
          ],
        },
      ]}
    />
  );
}

export function BankChargeListPage() {
  return (
    <RecordList<BankMove>
      title="Bank Charge List"
      description="Manage your Bank Charge entries"
      collection={bankCharges}
      addLabel="Add Bank Charge"
      addPath="/bank/charge"
      dateOf={(m) => m.date}
      textOf={(m) => `${m.bankName} ${m.invoice} ${m.chargeType} ${m.remarks}`}
      columns={[
        { header: 'Date', cell: (m) => dateCell(m.date) },
        { header: 'Invoice No', cell: (m) => mutedCell(m.invoice) },
        { header: 'Bank Account', cell: (m) => m.bankName, text: (m) => m.bankName },
        { header: 'Charge Type', cell: (m) => mutedCell(m.chargeType) },
        { header: 'Amount', numeric: true, cell: (m) => formatFixed(Number(m.amount)) },
        { header: 'Note', cell: (m) => mutedCell(m.remarks) },
      ]}
    />
  );
}
