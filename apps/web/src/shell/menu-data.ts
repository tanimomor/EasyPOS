import { ALL_ENTRIES, findEntry } from './all-menus';
import {
  CalendarCheck,
  CreditCard,
  Bell,
  Banknote,
  Building2,
  ChartLine,
  FileText,
  Landmark,
  MessageSquare,
  Settings,
  SquareCheck,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Warehouse,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Target,
  Truck,
  User,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/** built: the screen exists. designed: a picture exists, not built yet. none: no picture was given. */
export type MenuStatus = 'built' | 'designed' | 'none';

export interface MenuLeaf {
  label: string;
  path: string;
  status: MenuStatus;
}

export interface MenuGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Leaves in blocks; a line is drawn between blocks. */
  blocks: MenuLeaf[][];
}

export interface MenuSection {
  heading: string;
  groups: MenuGroup[];
}

const leaf = (label: string, path: string, status: MenuStatus): MenuLeaf => ({ label, path, status });
/** A screen with no design picture yet: it opens the placeholder. */
const n = (label: string, path: string): MenuLeaf => leaf(label, path, 'none');
const group = (id: string, label: string, icon: LucideIcon, blocks: MenuLeaf[][]): MenuGroup => ({ id, label, icon, blocks });

/** The sidebar, as in the designs. Group and entry names are the designs' own. */
export const MENU: MenuSection[] = [
  {
    heading: 'Dashboard',
    groups: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        blocks: [[leaf('Dashboard', '/dashboard', 'built'), leaf('Menu Dashboard', '/dashboard/menu', 'built')]],
      },
    ],
  },
  {
    heading: 'Inventory',
    groups: [
      {
        id: 'item',
        label: 'Item',
        icon: Package,
        blocks: [
          [
            leaf('Add Item', '/inventory/item/add-item', 'built'),
            leaf('View Items', '/inventory/item/view-items', 'built'),
            leaf('Barcode Generator', '/inventory/item/barcode-generator', 'built'),
            leaf('Transfer Item', '/inventory/item/transfer-item', 'built'),
          ],
          [
            leaf('IMEI Check & Change', '/inventory/item/imei-check', 'built'),
            leaf('Item Barcode Change', '/inventory/item/barcode-change', 'built'),
            leaf('Offer & Discount', '/inventory/item/offer-discount', 'built'),
          ],
          [
            leaf('Category', '/inventory/item/category', 'built'),
            leaf('Sub Category', '/inventory/item/sub-category', 'built'),
            leaf('Department', '/inventory/item/department', 'built'),
            leaf('Company', '/inventory/item/company', 'built'),
            leaf('Unit', '/inventory/item/unit', 'built'),
            leaf('Purchase From', '/inventory/item/purchase-from', 'built'),
          ],
        ],
      },
      {
        id: 'client',
        label: 'Client',
        icon: User,
        blocks: [
          [
            leaf('Add Client', '/client/add', 'built'),
            leaf('Clients List', '/client/list', 'built'),
            leaf('Add Road Setup', '/client/road-setup', 'built'),
            leaf('Membership Card Registration', '/client/membership-card', 'built'),
          ],
          [leaf('Client Payment', '/client/payment', 'built'), leaf('Payment List', '/client/payment-list', 'built')],
          [leaf('Client Receive', '/client/receive', 'built'), leaf('Received List', '/client/received-list', 'built')],
          [
            leaf('Shop Visit Information', '/client/shop-visit', 'built'),
            leaf('Shop Visit List', '/client/shop-visit-list', 'built'),
            leaf('Shop Visit Report', '/client/shop-visit-report', 'built'),
          ],
        ],
      },
      {
        id: 'purchase',
        label: 'Purchase',
        icon: ShoppingBag,
        blocks: [
          [leaf('Add Purchase Order', '/purchase/order', 'built'), leaf('Purchase Order List', '/purchase/order-list', 'built')],
          [leaf('Add Purchase', '/purchase/add', 'built'), leaf('Purchase List', '/purchase/list', 'built')],
          [leaf('Add Purchase Return', '/purchase/return', 'built'), leaf('Purchase Returned List', '/purchase/returned-list', 'built')],
        ],
      },
      {
        id: 'sales',
        label: 'Sales',
        icon: ShoppingCart,
        blocks: [
          [leaf('Sales Dashboard', '/sales/dashboard', 'built'), leaf('POS - Quick Sales', '/sales/pos', 'built')],
          [leaf('Add Sales Order', '/sales/order', 'built'), leaf('Sales Order List', '/sales/order-list', 'built')],
          [leaf('Add Sales', '/sales/add', 'built'), leaf('Sales List', '/sales/list', 'built')],
          [leaf('Sales Delivery', '/sales/delivery', 'built'), leaf('Delivered List', '/sales/delivered', 'built')],
          [leaf('Add Sales Return', '/sales/return', 'built'), leaf('Returned List', '/sales/returned-list', 'built')],
        ],
      },
    ],
  },
  {
    heading: 'Others',
    groups: [
      group('utility', 'Utility', Wrench, [
        [leaf('Add Transfer', '/others/transfer-entry', 'built'), leaf('Transfer List', '/others/transfer-list', 'built')],
        [leaf('Add Quotation', '/others/quotation-entry', 'built'), leaf('Quotation List', '/others/quotation-list', 'built')],
        [leaf('Add Chalan', '/others/chalan-entry', 'built'), leaf('Chalan List', '/others/chalan-list', 'built')],
        [leaf('Add Damage', '/others/damage-entry', 'built'), leaf('Damage List', '/others/damage-list', 'built')],
        [leaf('Stock Audit', '/others/stock-audit', 'built'), leaf('Stock Audit Report', '/others/stock-audit-report', 'built')],
      ]),
      group('discount-card', 'Discount Card', CreditCard, [
        [leaf('Add Membership Card', '/others/membership-card', 'built'), leaf('Membership Card List', '/others/membership-card-list', 'built')],
        [leaf('Add Coupon', '/others/coupon', 'built'), leaf('Coupon List', '/others/coupon-list', 'built')],
        [leaf('Add Gift Card', '/others/gift-card', 'built'), leaf('Gift Card List', '/others/gift-card-list', 'built')],
      ]),
      group('target', 'Target Settings', Target, [[leaf('Manage Targets', '/others/target-settings', 'built')]]),
      group('installment', 'Installment', CalendarCheck, [[leaf('Add Installment', '/others/installment', 'built'), leaf('Installment List', '/others/installment-list', 'built')]]),
      group('warranty', 'Warranty', ShieldCheck, [
        [
          leaf('Warranty Dashboard', '/others/warranty', 'built'),
          leaf('Received', '/others/warranty/received', 'built'),
          leaf('Sent to Supplier', '/others/warranty/sent-to-supplier', 'built'),
          leaf('Returned from Supplier', '/others/warranty/returned-from-supplier', 'built'),
          leaf('Delivered to Customer', '/others/warranty/delivered-to-customer', 'built'),
          leaf('Warranty List', '/others/warranty/list', 'built'),
          leaf('Warranty Reports', '/others/warranty/reports', 'built'),
        ],
      ]),
      group('monthly-bill', 'Monthly Bill', ReceiptText, [
        [leaf('Add Bill Item', '/others/monthly-bill/add-item', 'built'), leaf('Bill Item List', '/others/monthly-bill/item-list', 'built')],
        [leaf('Add Billing', '/others/monthly-bill', 'built'), leaf('Billing List', '/others/monthly-bill/billing-list', 'built')],
        [leaf('Monthly Bill Setting', '/others/monthly-bill/setting', 'built')],
      ]),
      group('vehicle', 'Vehicle Management', Truck, [
        [leaf('Vehicle Dashboard', '/others/vehicle-management', 'built')],
        [leaf('Add Vehicle', '/others/vehicle-management/add-vehicle', 'built'), leaf('Add Driver', '/others/vehicle-management/add-driver', 'built')],
        [leaf('Daily Collection Entry', '/others/vehicle-management/collection', 'built'), leaf('Daily Collection History', '/others/vehicle-management/collection-history', 'built')],
        [leaf('Add Service / Expense', '/others/vehicle-management/expense', 'built'), leaf('Service / Expense List', '/others/vehicle-management/expense-list', 'built')],
        [leaf('Add Downtime', '/others/vehicle-management/downtime', 'built'), leaf('Downtime List', '/others/vehicle-management/downtime-list', 'built')],
        [leaf('Vehicle Reports', '/others/vehicle-management/reports', 'built')],
        [
          leaf('Cylinder Test Setup', '/others/vehicle-management/cylinder-setup', 'built'),
          leaf('Add Cylinder Test', '/others/vehicle-management/cylinder-test', 'built'),
          leaf('Cylinder Test List', '/others/vehicle-management/cylinder-test-list', 'built'),
          leaf('Cylinder Test Reports', '/others/vehicle-management/cylinder-reports', 'built'),
        ],
      ]),
      group('mobile-banking', 'Mobile Banking', Smartphone, [
        [leaf('Mobile Banking Dashboard', '/others/mobile-banking', 'built')],
        [leaf('Add Transaction', '/others/mobile-banking/transaction', 'built'), leaf('Transaction List', '/others/mobile-banking/transaction-list', 'built'), leaf('Day-End Balance Check', '/others/mobile-banking/day-end', 'built')],
        [leaf('Due Book', '/others/mobile-banking/due-book', 'built')],
        [leaf('Mobile Banking Reports', '/others/mobile-banking/reports', 'built')],
        [leaf('Wallet & Opening Setup', '/others/mobile-banking/wallet-setup', 'built')],
      ]),
    ],
  },
  {
    heading: 'Employee',
    groups: [
      group('employee', 'Employee', Users, [
        [leaf('HR Dashboard', '/employee/hr-dashboard', 'built')],
        [
          leaf('Add Employee', '/employee', 'built'),
          leaf('Employee List', '/employee/list', 'built'),
          leaf('Salary Configuration', '/employee/salary-configuration', 'built'),
          leaf('Payment Salary', '/employee/payment-salary', 'built'),
          leaf('Payment List', '/employee/payment-list', 'built'),
        ],
        [n('SR Sales Commission', '/employee/sr-commission'), leaf('SR Commission List', '/employee/sr-commission-list', 'built')],
        [leaf('Take Attendance', '/employee/attendance', 'built')],
        [
          leaf('Add Honorarium Items', '/honorarium/add-items', 'built'),
          leaf('View Honorarium Items', '/honorarium/view-items', 'built'),
          leaf('Add Honorarium', '/honorarium/add', 'built'),
          leaf('View Honorarium', '/honorarium/view', 'built'),
        ],
      ]),
    ],
  },
  {
    heading: 'Bank',
    groups: [
      group('bank', 'Bank', Landmark, [
        [leaf('Add Bank', '/bank', 'built'), leaf('Bank List', '/bank/list', 'built')],
        [leaf('Bank Payment', '/bank/payment', 'built'), leaf('Bank Payment List', '/bank/payment-list', 'built')],
        [leaf('Bank Receive', '/bank/receive', 'built'), leaf('Bank Received List', '/bank/received-list', 'built')],
        [leaf('Bank Charge', '/bank/charge', 'built'), leaf('Bank Charge List', '/bank/charge-list', 'built')],
      ]),
      group('check', 'Check', SquareCheck, [
        [
          leaf('Pending Check', '/bank/pending-check-entry', 'built'),
          leaf('Payment Entry', '/bank/pending-check-payment', 'built'),
          leaf('Payment List', '/bank/pending-check-payment-list', 'built'),
          leaf('Receive Entry', '/bank/pending-check-receive', 'built'),
          leaf('Receive List', '/bank/pending-check-receive-list', 'built'),
        ],
      ]),
      group('assets', 'Assets', Warehouse, [
        [leaf('Add Asset', '/bank/assets/add', 'built'), leaf('Asset List', '/bank/assets/list', 'built')],
        [leaf('Asset Maintenance', '/bank/assets/maintenance', 'built'), leaf('Maintenance List', '/bank/assets/maintenance-list', 'built')],
        [leaf('Asset Sale / Dispose', '/bank/assets/disposal', 'built'), leaf('Sale / Dispose List', '/bank/assets/disposal-list', 'built')],
        [leaf('Asset Report', '/bank/assets/report', 'built')],
      ]),
    ],
  },
  {
    heading: 'Accounts',
    groups: [
      group('income', 'Income', TrendingUp, [[leaf('Add Income', '/accounts/add-income', 'built'), leaf('View Income', '/accounts/view-income', 'built'), leaf('Income Items Setup', '/accounts/income-items-setup', 'built')]]),
      group('expense', 'Expense', TrendingDown, [
        [
          leaf('Add Expense', '/accounts/add-expense', 'built'),
          leaf('View Expense', '/accounts/view-expense', 'built'),
          leaf('Expense Items Setup', '/accounts/expense-items-setup', 'built'),
          leaf('Expense Auto Settings', '/accounts/expense-auto-settings', 'built'),
        ],
      ]),
      group('item-income', 'Item Wise Income', TrendingUp, [[leaf('Add Item Wise Income', '/accounts/add-item-wise-income', 'built'), leaf('View Item Wise Income', '/accounts/view-item-wise-income', 'built')]]),
      group('item-expense', 'Item Wise Expense', TrendingDown, [[leaf('Add Item Wise Expense', '/accounts/add-item-wise-expense', 'built'), leaf('View Item Wise Expense', '/accounts/view-item-wise-expense', 'built')]]),
      group('billing', 'Billing', FileText, [[leaf('Add Other Bill', '/accounts/add-other-bill', 'built'), leaf('View Other Bills', '/accounts/view-other-bills', 'built')]]),
      group('cash', 'Cash', Banknote, [
        [leaf('Add Transfer', '/accounts/add-transfer', 'built'), leaf('View Transfer', '/accounts/view-transfer', 'built')],
        [leaf('Add Cash Adjustment', '/accounts/cash-adjustment', 'built'), leaf('Cash Count', '/accounts/cash-count', 'built')],
      ]),
    ],
  },
  {
    heading: 'Security & Setup',
    groups: [
      group('branch', 'Branch', Building2, [[n('Create Branch', '/security/create-branch'), n('User Branch Settings', '/security/branch-access'), leaf('Branch Information', '/security/branch-information', 'built')]]),
      group('user-management', 'User Management', UserPlus, [[n('Create User', '/security/create-user'), leaf('Change Password', '/security/change-password', 'built'), leaf('Setup Custom Login ID', '/security/change-password', 'built')]]),
      group('tools', 'Tools', Settings, [
        [leaf('Help Center', '/security/help-center', 'built')],
        [leaf('Project Settings', '/security/project-settings', 'built')],
        [leaf('New Ticket', '/security/new-ticket', 'built'), leaf('View Ticket', '/security/view-ticket', 'built')],
        [leaf('Add Reminder', '/security/reminder-entry', 'built'), leaf('Reminder List', '/security/reminder-list', 'built')],
        [n('Calculator', '/security/calculator')],
        [leaf('Sorol Note', '/security/sorol-note', 'built')],
        [leaf('Add Task', '/security/task', 'built'), leaf('Task List', '/security/task-list', 'built')],
      ]),
      group('sms', 'SMS', MessageSquare, [
        [
          n('SMS Number Entry', '/security/sms-number'),
          n('Send SMS (Single)', '/security/sms-single'),
          n('Send SMS (Custom)', '/security/sms-custom'),
          n('SMS Delivery Report', '/security/sms-report'),
          n('Purchase SMS', '/security/purchase-sms'),
          n('SMS Purchase History', '/security/sms-history'),
        ],
      ]),
      group('updates', 'Software Updates', Bell, [[leaf('All Updates', '/security/updates', 'built')]]),
    ],
  },
  { heading: 'Reports', groups: [{ id: 'reports', label: 'Reports', icon: ChartLine, blocks: [[leaf('All Reports Overview', '/reports', 'built')]] }] },
];

export const ALL_LEAVES: MenuLeaf[] = MENU.flatMap((s) => s.groups.flatMap((g) => g.blocks.flat()));

/** A sidebar entry, or an entry only the Menu Dashboard lists (it opens the placeholder). */
export const findLeaf = (path: string): MenuLeaf | undefined => {
  const sidebar = ALL_LEAVES.find((l) => l.path === path);
  if (sidebar) return sidebar;
  const entry = findEntry(path);
  return entry && { label: entry.label, path: entry.path, status: entry.status === 'built' ? 'built' : 'none' };
};

/** Placeholder routes for every menu entry that has no screen. */
export const PLACEHOLDER_PATHS = [...new Set([...ALL_LEAVES.filter((l) => l.status !== 'built').map((l) => l.path), ...ALL_ENTRIES.filter((x) => x.status !== 'built').map((x) => x.path)])];
