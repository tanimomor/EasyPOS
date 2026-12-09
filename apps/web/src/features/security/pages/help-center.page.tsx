import { Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { TextInput } from '@/shared/ui/field';
import { notInDesign } from '@/shared/ui/toast';
import { findLeaf } from '@/shell/menu-data';

/** A shortcut of the Help Center: what it is called and the screen it starts. A path of '' has no screen yet. */
const TOPICS: Array<[string, string]> = [
  ['Create Item', '/inventory/item/add-item'],
  ['Create Customer', '/client/add'],
  ['Sales Entry', '/sales/add'],
  ['Client Payment', '/client/payment'],
  ['Sales Report', '/reports'],
  ['POS Sales', '/sales/pos'],
  ['Purchase Entry', '/purchase/add'],
  ['Expense Entry', '/accounts/add-expense'],
  ['Income Entry', '/accounts/add-income'],
  ['Bank Payment', '/bank/payment'],
  ['Bank Receive', '/bank/receive'],
  ['Employee', '/employee'],
  ['Account Payment', ''],
  ['Account Receipt', ''],
  ['Journal Entry', ''],
  ['Contra Entry', ''],
  ['Item Transfer', '/inventory/item/transfer-item'],
  ['Damage', '/others/damage-entry'],
  ['Salary Payment', '/employee/payment-salary'],
  ['Attendance', '/employee/attendance'],
  ['Quotation', '/others/quotation-entry'],
  ['Sales Order', '/sales/order'],
  ['Sales Return', '/sales/return'],
  ['Purchase Return', '/purchase/return'],
  ['Purchase Order', '/purchase/order'],
  ['Sales Delivery', '/sales/delivery'],
  ['Challan', '/others/chalan-entry'],
  ['Cash Adjustment', '/accounts/cash-adjustment'],
  ['Cash Transfer', '/accounts/add-transfer'],
  ['Item Setup', '/inventory/item/category'],
  ['Bank Account', '/bank'],
  ['Expense / Income Heads', '/accounts/income-items-setup'],
  ['Chart of Accounts', ''],
  ['Create User', '/security/create-user'],
  ['Project Settings', '/security/project-settings'],
  ['How to Run a Report', '/reports'],
  ['Client Receive', '/client/receive'],
  ['Pending Check', '/bank/pending-check-entry'],
  ['Wages', '/honorarium/add'],
  ['Installment', '/others/installment'],
  ['Phone Book', ''],
  ['Reminder', '/security/reminder-entry'],
  ['Coupon Code', '/others/coupon'],
  ['Gift Card', '/others/gift-card'],
  ['Membership', '/client/membership-card'],
  ['SMS Number', '/security/sms-number'],
  ['Salary Setting', '/employee/salary-configuration'],
  ['Offer & Discount', '/inventory/item/offer-discount'],
  ['Sales Targets', '/others/target-settings'],
  ['Branch Setting', '/security/branch-information'],
  ['Account Category', ''],
  ['Wage Items', '/honorarium/add-items'],
  ['Change Password', '/security/change-password'],
  ['Others Bill', '/accounts/add-other-bill'],
  ['Item-wise Expense', '/accounts/add-item-wise-expense'],
  ['Item-wise Income', '/accounts/add-item-wise-income'],
  ['Item Barcode Change', '/inventory/item/barcode-change'],
  ['IMEI Check & Change', '/inventory/item/imei-check'],
  ['Task', '/security/task'],
  ['Sorol Note', '/security/sorol-note'],
  ['Warranty Received', '/others/warranty/received'],
  ['Sent to Supplier', '/others/warranty/sent-to-supplier'],
  ['Returned from Supplier', '/others/warranty/returned-from-supplier'],
  ['Delivered to Customer', '/others/warranty/delivered-to-customer'],
  ['SMS Purchase', '/security/purchase-sms'],
  ['Send SMS', '/security/sms-single'],
  ['Send Custom SMS', '/security/sms-custom'],
  ['Business Page', ''],
];

/** Help Center: a card for every task, each starting the screen where it is done. The video tutorials are not in the design. */
export function HelpCenterPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const shown = TOPICS.filter(([name]) => name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Help Center" description="Learn by yourself — guides and tutorials" brandTitle />
      <label className="field" style={{ position: 'relative' }}>
        <span className="field__label">
          <Search size={14} aria-hidden="true" /> Search
        </span>
        <TextInput placeholder="Search a task..." aria-label="Search help topics" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <h2 className="record__section">Interactive Tutorials</h2>
      <ul className="stat-row" style={{ listStyle: 'none', padding: 0 }}>
        {shown.map(([name, path]) => (
          <li key={name} className="card" style={{ padding: 14, display: 'grid', gap: 8 }}>
            <strong>{name}</strong>
            <Button
              small
              variant="primary"
              onClick={() => (path && findLeaf(path)?.status === 'built' ? navigate(path) : notInDesign(name))}
            >
              Start
            </Button>
          </li>
        ))}
        {shown.length === 0 && <li className="muted">No topic matches.</li>}
      </ul>
      <h2 className="record__section">Video Tutorials</h2>
      <p className="muted">The video player is not in the design yet.</p>
    </>
  );
}
