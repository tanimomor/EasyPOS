import { Star } from 'lucide-react';
import { formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { toast } from '@/shared/ui/toast';
import { banks, type BankInfo } from '../bank-data';

export function BankListPage() {
  const makeDefault = (b: BankInfo) => {
    const store = banks.useRows.getState();
    store.rows.forEach((r) => r.isDefault && r.id !== b.id && store.update(r.id, { isDefault: false }));
    store.update(b.id, { isDefault: true });
    toast(`${b.accountName} is now the default bank.`);
  };
  return (
    <RecordList<BankInfo>
      title="Bank Info List"
      description="Manage your Bank Info List"
      collection={banks}
      addLabel="New Bank Entry"
      addPath="/bank"
      textOf={(b) => `${b.accountName} ${b.accountNo} ${b.address} ${b.type}`}
      rowActions={(b) => b.type === 'Bank/Card' && <Button small icon={<Star size={16} fill={b.isDefault ? 'currentColor' : 'none'} />} aria-label={`Make ${b.accountName} the default`} onClick={() => makeDefault(b)} />}
      columns={[
        { header: 'Account Name', cell: (b) => b.accountName, text: (b) => b.accountName },
        { header: 'Account No', cell: (b) => mutedCell(b.accountNo) },
        { header: 'Address', cell: (b) => mutedCell(b.address) },
        { header: 'Type', cell: (b) => mutedCell(b.type) },
        { header: 'Opening Balance', cell: (b) => mutedCell(formatNumber(Number(b.opening) || 0)) },
        { header: 'Is Default', cell: (b) => mutedCell(b.isDefault ? 'Yes' : 'No') },
        { header: 'Status', cell: (b) => (b.active ? statusPill('Active') : statusPill('Inactive', 'neutral')) },
      ]}
    />
  );
}
