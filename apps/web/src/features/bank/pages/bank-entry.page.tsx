import { RecordForm } from '@/shared/ui/record-form';
import { BANK_TYPES, banks, type BankInfo } from '../bank-data';

export function BankEntryPage() {
  const groups = [...new Set(banks.useRows((s) => s.rows).map((b) => b.group).filter(Boolean))];
  return (
    <RecordForm<BankInfo>
      title="Bank Info Entry"
      description="Add Bank Bank Info Details"
      collection={banks}
      refKey="accountName"
      noun="Bank"
      listPath="/bank/list"
      print={false}
      listLabel="View"
      blank={() => ({ type: 'Bank/Card', group: '', accountName: '', accountNo: '', address: '', knownPerson: '', designation: '', mobile: '', opening: 0, balance: 0, isDefault: false, active: true })}
      sections={[
        {
          cols: 2,
          fields: [
            { key: 'type', label: 'Type', kind: 'select', options: BANK_TYPES },
            { key: 'group', label: 'Group', placeholder: '— Select or type new —', hint: groups.length ? `Existing: ${groups.join(', ')}` : undefined },
            { key: 'accountName', label: 'Account Name', placeholder: 'e.g. Islami Bank', required: true },
            { key: 'accountNo', label: 'Account No * (No Change)', placeholder: 'e.g. 123###', required: true },
            { key: 'address', label: 'Address', placeholder: 'e.g. Mirpur Branch' },
            { key: 'knownPerson', label: 'Known Person', placeholder: 'Known Person' },
            { key: 'designation', label: 'Designation', placeholder: 'Person Designation' },
            { key: 'mobile', label: 'Mobile', kind: 'phone', placeholder: '01#####' },
            { key: 'opening', label: 'Opening Balance', kind: 'number' },
            { key: 'isDefault', label: 'Is Default', kind: 'check' },
            { key: 'active', label: 'Active', kind: 'check', hint: 'Inactive banks are hidden from all bank dropdowns & searches.' },
          ],
        },
      ]}
    />
  );
}
