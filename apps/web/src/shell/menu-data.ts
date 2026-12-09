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
          [leaf('Client Payment', '/client/payment', 'none'), leaf('Payment List', '/client/payment-list', 'none')],
          [leaf('Client Receive', '/client/receive', 'none'), leaf('Received List', '/client/received-list', 'none')],
          [
            leaf('Shop Visit Information', '/client/shop-visit', 'none'),
            leaf('Shop Visit List', '/client/shop-visit-list', 'none'),
            leaf('Shop Visit Report', '/client/shop-visit-report', 'none'),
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
        [n('Add Transfer', '/others/transfer-entry'), n('Transfer List', '/others/transfer-list')],
        [n('Add Quotation', '/others/quotation-entry'), n('Quotation List', '/others/quotation-list')],
        [n('Add Chalan', '/others/chalan-entry'), n('Chalan List', '/others/chalan-list')],
        [n('Add Damage', '/others/damage-entry'), n('Damage List', '/others/damage-list')],
        [n('Stock Audit', '/others/stock-audit'), n('Stock Audit Report', '/others/stock-audit-report')],
      ]),
      group('discount-card', 'Discount Card', CreditCard, [
        [n('Add Membership Card', '/others/membership-card'), n('Membership Card List', '/others/membership-card-list')],
        [n('Add Coupon', '/others/coupon'), n('Coupon List', '/others/coupon-list')],
        [n('Add Gift Card', '/others/gift-card'), n('Gift Card List', '/others/gift-card-list')],
      ]),
      group('target', 'Target Settings', Target, [[n('Manage Targets', '/others/target-settings')]]),
      group('installment', 'Installment', CalendarCheck, [[n('Add Installment', '/others/installment'), n('Installment List', '/others/installment-list')]]),
      group('warranty', 'Warranty', ShieldCheck, [
        [
          n('Warranty Dashboard', '/others/warranty'),
          n('Received', '/others/warranty/received'),
          n('Sent to Supplier', '/others/warranty/sent-to-supplier'),
          n('Returned from Supplier', '/others/warranty/returned-from-supplier'),
          n('Delivered to Customer', '/others/warranty/delivered-to-customer'),
          n('Warranty List', '/others/warranty/list'),
          n('Warranty Reports', '/others/warranty/reports'),
        ],
      ]),
      group('monthly-bill', 'Monthly Bill', ReceiptText, [
        [n('Add Bill Item', '/others/monthly-bill/add-item'), n('Bill Item List', '/others/monthly-bill/item-list')],
        [n('Add Billing', '/others/monthly-bill'), n('Billing List', '/others/monthly-bill/billing-list')],
        [n('Monthly Bill Setting', '/others/monthly-bill/setting')],
      ]),
      group('vehicle', 'Vehicle Management', Truck, [
        [n('Vehicle Dashboard', '/others/vehicle-management')],
        [n('Add Vehicle', '/others/vehicle-management/add-vehicle'), n('Add Driver', '/others/vehicle-management/add-driver')],
        [n('Daily Collection Entry', '/others/vehicle-management/collection'), n('Daily Collection History', '/others/vehicle-management/collection-history')],
        [n('Add Service / Expense', '/others/vehicle-management/expense'), n('Service / Expense List', '/others/vehicle-management/expense-list')],
        [n('Add Downtime', '/others/vehicle-management/downtime'), n('Downtime List', '/others/vehicle-management/downtime-list')],
        [n('Vehicle Reports', '/others/vehicle-management/reports')],
        [
          n('Cylinder Test Setup', '/others/vehicle-management/cylinder-setup'),
          n('Add Cylinder Test', '/others/vehicle-management/cylinder-test'),
          n('Cylinder Test List', '/others/vehicle-management/cylinder-test-list'),
          n('Cylinder Test Reports', '/others/vehicle-management/cylinder-reports'),
        ],
      ]),
      group('mobile-banking', 'Mobile Banking', Smartphone, [
        [n('Mobile Banking Dashboard', '/others/mobile-banking')],
        [n('Add Transaction', '/others/mobile-banking/transaction'), n('Transaction List', '/others/mobile-banking/transaction-list'), n('Day-End Balance Check', '/others/mobile-banking/day-end')],
        [n('Due Book', '/others/mobile-banking/due-book')],
        [n('Mobile Banking Reports', '/others/mobile-banking/reports')],
        [n('Wallet & Opening Setup', '/others/mobile-banking/wallet-setup')],
      ]),
    ],
  },
  {
    heading: 'Employee',
    groups: [
      group('employee', 'Employee', Users, [
        [n('HR Dashboard', '/employee/hr-dashboard')],
        [
          n('Add Employee', '/employee'),
          n('Employee List', '/employee/list'),
          n('Salary Configuration', '/employee/salary-configuration'),
          n('Payment Salary', '/employee/payment-salary'),
          n('Payment List', '/employee/payment-list'),
        ],
        [n('SR Sales Commission', '/employee/sr-commission'), n('SR Commission List', '/employee/sr-commission-list')],
        [n('Take Attendance', '/employee/attendance')],
        [
          n('Add Honorarium Items', '/honorarium/add-items'),
          n('View Honorarium Items', '/honorarium/view-items'),
          n('Add Honorarium', '/honorarium/add'),
          n('View Honorarium', '/honorarium/view'),
        ],
      ]),
    ],
  },
  {
    heading: 'Bank',
    groups: [
      group('bank', 'Bank', Landmark, [
        [n('Add Bank', '/bank'), n('Bank List', '/bank/list')],
        [n('Bank Payment', '/bank/payment'), n('Bank Payment List', '/bank/payment-list')],
        [n('Bank Receive', '/bank/receive'), n('Bank Received List', '/bank/received-list')],
        [n('Bank Charge', '/bank/charge'), n('Bank Charge List', '/bank/charge-list')],
      ]),
      group('check', 'Check', SquareCheck, [
        [
          n('Pending Check', '/bank/pending-check-entry'),
          n('Payment Entry', '/bank/pending-check-payment'),
          n('Payment List', '/bank/pending-check-payment-list'),
          n('Receive Entry', '/bank/pending-check-receive'),
          n('Receive List', '/bank/pending-check-receive-list'),
        ],
      ]),
      group('assets', 'Assets', Warehouse, [
        [n('Add Asset', '/bank/assets/add'), n('Asset List', '/bank/assets/list')],
        [n('Asset Maintenance', '/bank/assets/maintenance'), n('Maintenance List', '/bank/assets/maintenance-list')],
        [n('Asset Sale / Dispose', '/bank/assets/disposal'), n('Sale / Dispose List', '/bank/assets/disposal-list')],
        [n('Asset Report', '/bank/assets/report')],
      ]),
    ],
  },
  {
    heading: 'Accounts',
    groups: [
      group('income', 'Income', TrendingUp, [[n('Add Income', '/accounts/add-income'), n('View Income', '/accounts/view-income'), n('Income Items Setup', '/accounts/income-items-setup')]]),
      group('expense', 'Expense', TrendingDown, [
        [
          n('Add Expense', '/accounts/add-expense'),
          n('View Expense', '/accounts/view-expense'),
          n('Expense Items Setup', '/accounts/expense-items-setup'),
          n('Expense Auto Settings', '/accounts/expense-auto-settings'),
        ],
      ]),
      group('item-income', 'Item Wise Income', TrendingUp, [[n('Add Item Wise Income', '/accounts/add-item-wise-income'), n('View Item Wise Income', '/accounts/view-item-wise-income')]]),
      group('item-expense', 'Item Wise Expense', TrendingDown, [[n('Add Item Wise Expense', '/accounts/add-item-wise-expense'), n('View Item Wise Expense', '/accounts/view-item-wise-expense')]]),
      group('billing', 'Billing', FileText, [[n('Add Other Bill', '/accounts/add-other-bill'), n('View Other Bills', '/accounts/view-other-bills')]]),
      group('cash', 'Cash', Banknote, [
        [n('Add Transfer', '/accounts/add-transfer'), n('View Transfer', '/accounts/view-transfer')],
        [n('Add Cash Adjustment', '/accounts/cash-adjustment'), n('Cash Count', '/accounts/cash-count')],
      ]),
    ],
  },
  {
    heading: 'Security & Setup',
    groups: [
      group('branch', 'Branch', Building2, [[n('Create Branch', '/security/create-branch'), n('User Branch Settings', '/security/branch-access'), n('Branch Information', '/security/branch-information')]]),
      group('user-management', 'User Management', UserPlus, [[n('Create User', '/security/create-user'), n('Change Password', '/security/change-password'), n('Setup Custom Login ID', '/security/custom-login-id')]]),
      group('tools', 'Tools', Settings, [
        [n('Help Center', '/security/help-center')],
        [n('Project Settings', '/security/project-settings')],
        [n('New Ticket', '/security/new-ticket'), n('View Ticket', '/security/view-ticket')],
        [n('Add Reminder', '/security/reminder-entry'), n('Reminder List', '/security/reminder-list')],
        [n('Calculator', '/security/calculator')],
        [n('Sorol Note', '/security/sorol-note')],
        [n('Add Task', '/security/task'), n('Task List', '/security/task-list')],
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
      group('updates', 'Software Updates', Bell, [[n('All Updates', '/security/updates')]]),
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
