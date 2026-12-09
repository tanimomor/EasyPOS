import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Bell, Banknote, Building2, CalendarClock, ChartLine, ClipboardCheck, CreditCard, HandCoins, IdCard, KeyRound,
  LayoutGrid, List, Map as MapIcon, MessageSquare, MonitorSmartphone, Package, BadgePercent, RotateCcw, ScanBarcode, Settings, Shield, ShoppingBag, ShoppingCart,
  Smartphone, SquareCheck, Store, Ruler, Ticket, TrendingDown, TrendingUp, TriangleAlert, Truck, User, UserPlus, Users, Wallet, FileText,
  type LucideIcon,
} from 'lucide-react';

/** One entry of the Menu Dashboard's "All Menus". Its icon is the one the design shows. */
export interface MenuEntry {
  key: string;
  label: string;
  /** The group it belongs to, shown under its name on a favourite tile. */
  group: string;
  icon: LucideIcon;
  path: string;
  /** built: the screen exists. none: no picture was given, so it opens the placeholder. */
  status: 'built' | 'none';
  /** The name the favourite tile shows, when the design shows another one. */
  tileLabel?: string;
}

export interface MenuCategory {
  name: string;
  entries: MenuEntry[];
}

const e = (group: string, label: string, icon: LucideIcon, path: string, status: 'built' | 'none' = 'none', tileLabel?: string): MenuEntry => ({
  key: path,
  label,
  group,
  icon,
  path,
  status,
  tileLabel,
});

/** "All Menus", in the order and with the names of the design. */
export const ALL_MENUS: MenuCategory[] = [
  {
    name: 'Accounts',
    entries: [
      e('Accounts', 'Add Income', TrendingUp, '/accounts/add-income', 'built'),
      e('Accounts', 'View Income', List, '/accounts/view-income', 'built'),
      e('Accounts', 'Add Expense', TrendingDown, '/accounts/add-expense', 'built'),
      e('Accounts', 'View Expense', List, '/accounts/view-expense', 'built'),
      e('Accounts', 'Income Items Setup', Settings, '/accounts/income-items-setup', 'built'),
      e('Accounts', 'Add Item Wise Income', TrendingUp, '/accounts/add-item-wise-income', 'built'),
      e('Accounts', 'View Item Wise Income', List, '/accounts/view-item-wise-income', 'built'),
      e('Accounts', 'Add Item Wise Expense', TrendingDown, '/accounts/add-item-wise-expense', 'built'),
      e('Accounts', 'View Item Wise Expense', List, '/accounts/view-item-wise-expense', 'built'),
      e('Accounts', 'Add Other Bill', FileText, '/accounts/add-other-bill', 'built'),
      e('Accounts', 'View Other Bills', List, '/accounts/view-other-bills', 'built'),
      e('Accounts', 'Add Transfer', ArrowLeftRight, '/accounts/add-transfer', 'built'),
      e('Accounts', 'View Transfer', List, '/accounts/view-transfer', 'built'),
    ],
  },
  {
    name: 'Bank',
    entries: [
      e('Bank', 'Bank Entry', User, '/bank', 'built'),
      e('Bank', 'Bank List', List, '/bank/list', 'built'),
      e('Bank', 'Bank Payment', CreditCard, '/bank/payment', 'built'),
      e('Bank', 'Bank Payment List', List, '/bank/payment-list', 'built'),
      e('Bank', 'Bank Receive', Wallet, '/bank/receive', 'built'),
      e('Bank', 'Bank Received List', List, '/bank/received-list', 'built'),
      e('Bank', 'Pending Check Entry', SquareCheck, '/bank/pending-check-entry', 'built'),
      e('Bank', 'Pending Check Payment', ArrowUpRight, '/bank/pending-check-payment', 'built'),
      e('Bank', 'Pending Check Receive', ArrowDownLeft, '/bank/pending-check-receive', 'built'),
    ],
  },
  {
    name: 'Client',
    entries: [
      e('Client', 'Client Entry', User, '/client/add', 'built'),
      e('Client', 'Clients List', Users, '/client/list', 'built'),
      e('Client', 'Road Setup', MapIcon, '/client/road-setup', 'built'),
      e('Client', 'Membership Card Registration', IdCard, '/client/membership-card', 'built', 'Membership Card'),
    ],
  },
  { name: 'Client Payment', entries: [e('Client Payment', 'Client Payment', CreditCard, '/client/payment', 'built'), e('Client Payment', 'Payment List', List, '/client/payment-list', 'built')] },
  { name: 'Client Receive', entries: [e('Client Receive', 'Client Receive', Wallet, '/client/receive', 'built'), e('Client Receive', 'Received List', List, '/client/received-list', 'built')] },
  {
    name: 'Dashboard',
    entries: [e('Dashboard', 'Dashboard', LayoutGrid, '/dashboard', 'built'), e('Dashboard', 'Menu Dashboard', List, '/dashboard/menu', 'built')],
  },
  {
    name: 'Employee',
    entries: [
      e('Employee', 'HR Dashboard', LayoutGrid, '/employee/hr-dashboard', 'built'),
      e('Employee', 'Add Employee', Users, '/employee', 'built'),
      e('Employee', 'Employee List', List, '/employee/list', 'built'),
      e('Employee', 'Salary Configuration', Settings, '/employee/salary-configuration', 'built'),
      e('Employee', 'Payment Salary', Banknote, '/employee/payment-salary', 'built'),
      e('Employee', 'Payment List', List, '/employee/payment-list', 'built'),
      e('Employee', 'Employee Attendance', ClipboardCheck, '/employee/attendance', 'built'),
    ],
  },
  {
    name: 'Honorarium',
    entries: [
      e('Honorarium', 'Add Items', List, '/honorarium/add-items', 'built'),
      e('Honorarium', 'View Items', List, '/honorarium/view-items', 'built'),
      e('Honorarium', 'Add Honorarium', HandCoins, '/honorarium/add', 'built', 'Add Wages'),
      e('Honorarium', 'View Honorarium', List, '/honorarium/view', 'built'),
    ],
  },
  {
    name: 'Inventory',
    entries: [
      e('Inventory', 'Add Item', Package, '/inventory/item/add-item', 'built'),
      e('Inventory', 'View Items', List, '/inventory/item/view-items', 'built'),
      e('Inventory', 'Barcode Generator', ScanBarcode, '/inventory/item/barcode-generator', 'built'),
      e('Inventory', 'Transfer Item', ArrowLeftRight, '/inventory/item/transfer-item', 'built'),
      e('Inventory', 'IMEI Check & Change', Smartphone, '/inventory/item/imei-check', 'built'),
      e('Inventory', 'Item Barcode Change', ScanBarcode, '/inventory/item/barcode-change', 'built'),
      e('Inventory', 'Offer & Discount', BadgePercent, '/inventory/item/offer-discount', 'built'),
      e('Inventory', 'Category', LayoutGrid, '/inventory/item/category', 'built'),
      e('Inventory', 'Sub Category', LayoutGrid, '/inventory/item/sub-category', 'built'),
      e('Inventory', 'Department', Building2, '/inventory/item/department', 'built'),
      e('Inventory', 'Company', Store, '/inventory/item/company', 'built'),
      e('Inventory', 'Unit', Ruler, '/inventory/item/unit', 'built'),
      e('Inventory', 'Purchase From', ShoppingBag, '/inventory/item/purchase-from', 'built'),
    ],
  },
  {
    name: 'Others',
    entries: [
      e('Others', 'Transfer Entry', FileText, '/others/transfer-entry', 'built'),
      e('Others', 'Transfer List', List, '/others/transfer-list', 'built'),
      e('Others', 'Quotation Entry', FileText, '/others/quotation-entry', 'built'),
      e('Others', 'Quotation List', List, '/others/quotation-list', 'built'),
      e('Others', 'Chalan Entry', Truck, '/others/chalan-entry', 'built'),
      e('Others', 'Chalan List', List, '/others/chalan-list', 'built'),
      e('Others', 'Damage Entry', TriangleAlert, '/others/damage-entry', 'built'),
      e('Others', 'Damage List', List, '/others/damage-list', 'built'),
    ],
  },
  {
    name: 'Purchases',
    entries: [
      e('Purchases', 'Purchase Order Entry', ShoppingBag, '/purchase/order', 'built'),
      e('Purchases', 'Purchase Order List', List, '/purchase/order-list', 'built'),
      e('Purchases', 'Purchase Entry', ShoppingBag, '/purchase/add', 'built'),
      e('Purchases', 'Purchase List', List, '/purchase/list', 'built'),
      e('Purchases', 'Purchase Return Entry', RotateCcw, '/purchase/return', 'built'),
      e('Purchases', 'Purchase Returned List', List, '/purchase/returned-list', 'built'),
    ],
  },
  { name: 'Reports', entries: [e('Reports', 'All Reports Overview', ChartLine, '/reports', 'built')] },
  {
    name: 'Sales',
    entries: [
      e('Sales', 'POS - Quick Sales', MonitorSmartphone, '/sales/pos', 'built'),
      e('Sales', 'Sales Order Entry', ShoppingCart, '/sales/order', 'built'),
      e('Sales', 'Sales Order List', List, '/sales/order-list', 'built'),
      e('Sales', 'Sales Entry', ShoppingCart, '/sales/add', 'built'),
      e('Sales', 'Sales List', List, '/sales/list', 'built'),
      e('Sales', 'Sales Delivery', Truck, '/sales/delivery', 'built'),
      e('Sales', 'Delivered List', List, '/sales/delivered', 'built'),
      e('Sales', 'Sales Return Entry', RotateCcw, '/sales/return', 'built'),
      e('Sales', 'Returned List', List, '/sales/returned-list', 'built'),
    ],
  },
  {
    name: 'Security',
    entries: [
      e('Security', 'Create Branch', Shield, '/security/create-branch'),
      e('Security', 'Branch Access', Shield, '/security/branch-access'),
      e('Security', 'Branch Information', Settings, '/security/branch-information', 'built'),
      e('Security', 'Create User', UserPlus, '/security/create-user'),
      e('Security', 'Change Password', KeyRound, '/security/change-password'),
      e('Security', 'Purchase SMS', MessageSquare, '/security/purchase-sms'),
      e('Security', 'New Ticket', Ticket, '/security/new-ticket'),
      e('Security', 'View Ticket', List, '/security/view-ticket'),
      e('Security', 'Reminder Entry', Bell, '/security/reminder-entry'),
      e('Security', 'Reminder List', List, '/security/reminder-list'),
      e('Security', 'Installment Entry', CalendarClock, '/security/installment-entry', 'built'),
      e('Security', 'Installment List', List, '/security/installment-list', 'built'),
    ],
  },
];

export const ALL_ENTRIES: MenuEntry[] = ALL_MENUS.flatMap((c) => c.entries);
export const findEntry = (path: string) => ALL_ENTRIES.find((x) => x.path === path);

/** The favourites the design starts with, in its order. */
export const DEFAULT_FAVORITES = [
  '/client/receive', '/client/membership-card', '/client/road-setup', '/client/list', '/client/add', '/bank/receive', '/bank/payment-list', '/bank/payment',
  '/bank/list', '/bank', '/accounts/income-items-setup', '/accounts/view-expense', '/accounts/add-expense', '/accounts/view-income', '/accounts/add-income',
  '/employee/payment-salary', '/honorarium/add', '/security/new-ticket', '/reports', '/inventory/item/barcode-generator', '/inventory/item/add-item',
];
