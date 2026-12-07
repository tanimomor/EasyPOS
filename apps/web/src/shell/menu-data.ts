import { ALL_ENTRIES, findEntry } from './all-menus';
import {
  CalendarCheck,
  CreditCard,
  Landmark,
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
const single = (id: string, label: string, icon: LucideIcon, path: string): MenuGroup => ({
  id,
  label,
  icon,
  blocks: [[leaf(label, path, 'none')]],
});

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
      single('utility', 'Utility', Wrench, '/others/utility'),
      single('discount-card', 'Discount Card', CreditCard, '/others/discount-card'),
      single('target', 'Target Settings', Target, '/others/target-settings'),
      single('installment', 'Installment', CalendarCheck, '/others/installment'),
      single('warranty', 'Warranty', ShieldCheck, '/others/warranty'),
      single('monthly-bill', 'Monthly Bill', ReceiptText, '/others/monthly-bill'),
      single('vehicle', 'Vehicle Management', Truck, '/others/vehicle-management'),
      single('mobile-banking', 'Mobile Banking', Smartphone, '/others/mobile-banking'),
    ],
  },
  { heading: 'Employee', groups: [single('employee', 'Employee', Users, '/employee')] },
  { heading: 'Bank', groups: [single('bank', 'Bank', Landmark, '/bank')] },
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
