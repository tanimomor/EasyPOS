import { isoDate } from '@/shared/lib/format';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { PAY_MODES, salaryPayments, type SalaryPayment } from '../employee-data';
import { useEmployees } from '../employees-store';

export function PaymentSalaryPage() {
  const people = useEmployees();
  const paid = salaryPayments.useRows((s) => s.rows);

  const derive = (d: Draft): Draft => {
    const p = people.find((x) => x.id === d.employeeId);
    return p ? { ...d, employeeName: p.name, mobile: p.mobile, address: p.presentAddress } : { ...d, employeeName: '', mobile: '', address: '' };
  };
  const balanceOf = (id: string) => {
    const p = people.find((x) => x.id === id);
    return (Number(p?.opening) || 0) - paid.filter((x) => x.employeeId === id).reduce((a, b) => a + (Number(b.amount) || 0), 0);
  };

  return (
    <RecordForm<SalaryPayment>
      title="Salary Disbursement"
      description="Easily disburse monthly salaries to your employees."
      breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Employee Payment Salary Entry' }]}
      collection={salaryPayments}
      refPrefix="EP"
      refKey="invoice"
      noun="Salary payment"
      listPath="/employee/payment-list"
      derive={derive}
      sections={(d) => [
        {
          cols: 3,
          fields: [
            { key: 'invoice', label: 'Invoice Number', kind: 'readonly', required: true },
            { key: 'date', label: 'Date', kind: 'date', required: true },
            { key: 'employeeId', label: 'Search Employee', kind: 'select', required: true, options: people.map((p) => ({ value: p.id, label: `${p.ref} - ${p.name}` })), hint: d.employeeId ? `Balance: ${balanceOf(String(d.employeeId)).toFixed(2)}` : 'Balance: 0.00' },
            { key: 'employeeName', label: 'Employee Name', kind: 'readonly' },
            { key: 'mobile', label: 'Mobile', kind: 'readonly' },
            { key: 'address', label: 'Address', kind: 'readonly' },
            { key: 'amount', label: 'Amount', kind: 'number', required: true },
            { key: 'payMode', label: 'Pay Mode', kind: 'select', options: PAY_MODES },
            { key: 'note', label: 'Note' },
            { key: 'sms', label: 'Send SMS', kind: 'check' },
          ],
        },
      ]}
      validate={(d) => (Number(d.amount) > 0 ? null : 'Amount must be more than zero.')}
      blank={(ref) => ({ invoice: ref, date: isoDate(), employeeId: '', employeeName: '', mobile: '', address: '', amount: '', payMode: 'Cash', note: '', sms: false, entry: 'Demo' })}
    />
  );
}
