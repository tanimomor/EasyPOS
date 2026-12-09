import { formatFixed } from '@/shared/lib/format';
import { dateCell, mutedCell, printLines, RecordList } from '@/shared/ui/record-list';
import { salaryPayments, type SalaryPayment } from '../employee-data';

export function SalaryPaymentListPage() {
  return (
    <RecordList<SalaryPayment>
      title="Salary Payment List"
      description="Manage employee salary disbursements with accuracy and ease."
      breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Employee Payment Salary List' }]}
      collection={salaryPayments}
      addLabel="New Payment"
      addPath="/employee/payment-salary"
      dateOf={(p) => p.date}
      textOf={(p) => `${p.employeeName} ${p.invoice} ${p.mobile}`}
      printRow={(p) => printLines(p.invoice, [['Employee', p.employeeName], ['Amount', formatFixed(Number(p.amount))], ['Pay Mode', p.payMode], ['Date', p.date]])}
      columns={[
        { header: 'Name', cell: (p) => p.employeeName, text: (p) => p.employeeName },
        { header: 'Invoice', cell: (p) => mutedCell(p.invoice) },
        { header: 'Date', cell: (p) => dateCell(p.date) },
        { header: 'Employee ID', cell: (p) => mutedCell(p.employeeId.slice(0, 8)) },
        { header: 'Mobile', cell: (p) => mutedCell(p.mobile) },
        { header: 'Amount', numeric: true, cell: (p) => formatFixed(Number(p.amount)) },
        { header: 'Pay Mode', cell: (p) => mutedCell(p.payMode) },
        { header: 'Entry', cell: (p) => mutedCell(p.entry) },
      ]}
    />
  );
}
