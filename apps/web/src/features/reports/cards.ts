import {
  ArrowRightLeft, Ban, BanknoteArrowUp, BookOpen, Boxes, CalendarCheck, ChartLine, Coins, FileSignature, FileText, Gift, HandCoins, Landmark, Package, Receipt, ReceiptText,
  RotateCcw, Settings, ShieldCheck, ShoppingCart, Store, User, Users, Wallet, Warehouse, type LucideIcon,
} from 'lucide-react';

export interface ReportCard {
  /** Also the address, /reports/<id>. */
  id: string;
  title: string;
  text: string;
  icon: LucideIcon;
}

/** The cards of the Reports Dashboard, in the order of the design. One with no entry in REPORTS shows as "Later". */
export const CARDS: ReportCard[] = [
  { id: 'items', title: 'Item Reports', text: 'Track and analyze item details', icon: Package },
  { id: 'clients', title: 'Client Reports', text: 'View client information and stats', icon: User },
  { id: 'client-payment', title: 'Client Payment Reports', text: 'Track payments made to clients', icon: HandCoins },
  { id: 'client-receive', title: 'Client Receive Reports', text: 'Track payments received from clients', icon: ReceiptText },
  { id: 'shop-visit', title: 'Shop Visit Reports', text: 'Shop / customer visits & follow-ups', icon: Store },
  { id: 'salary-payment', title: 'Salary Payment Reports', text: 'View employee salary payment records', icon: Wallet },
  { id: 'employee', title: 'Employee Reports', text: 'Analyze employee sales', icon: Users },
  { id: 'attendance', title: 'Attendance Reports', text: 'See present, absent and leave history', icon: CalendarCheck },
  { id: 'salary-settings', title: 'Employee Salary Settings', text: 'View employee salary settings reports', icon: Settings },
  { id: 'bank', title: 'Bank Reports', text: 'Track and review bank transactions', icon: Landmark },
  { id: 'pending-cheque', title: 'Pending Cheque Report', text: 'Pending cheque entry, payment & receive', icon: BanknoteArrowUp },
  { id: 'asset', title: 'Asset Reports', text: 'Asset register, depreciation, maintenance & sale', icon: Warehouse },
  { id: 'warranty', title: 'Warranty Reports', text: 'Track warranty jobs, suppliers & repairs', icon: ShieldCheck },
  { id: 'others-bill', title: 'Others Bill Reports', text: 'View others bill reports (Head+Details & Current view)', icon: FileText },
  { id: 'item-wise-income', title: 'Item Wise Income', text: 'View item wise income reports', icon: ChartLine },
  { id: 'item-wise-expense', title: 'Item Wise Expense', text: 'View item wise expense reports', icon: Coins },
  { id: 'purchase', title: 'Purchase Reports', text: 'Review purchase transactions', icon: ShoppingCart },
  { id: 'purchase-return', title: 'Purchase Return Reports', text: 'Manage purchase return records', icon: RotateCcw },
  { id: 'sales', title: 'Sales Reports', text: 'View and analyze sales records', icon: Receipt },
  { id: 'sales-return', title: 'Sales Return Reports', text: 'Manage returned sales transactions', icon: RotateCcw },
  { id: 'transfer', title: 'Transfer Reports', text: 'View product transfer details', icon: ArrowRightLeft },
  { id: 'damage', title: 'Damage Reports', text: 'Track damaged items and losses', icon: Ban },
  { id: 'income', title: 'Income Reports', text: 'Analyze company income streams', icon: ChartLine },
  { id: 'quotation', title: 'Quotation Reports', text: 'View quotation reports', icon: FileSignature },
  { id: 'chalan', title: 'Chalan Reports', text: 'View chalan reports', icon: FileText },
  { id: 'honorarium', title: 'Honorarium Reports', text: 'View date-wise honorarium reports', icon: Gift },
  { id: 'expense', title: 'Expense Reports', text: 'Review expense details', icon: Coins },
  { id: 'stock', title: 'Stock Reports', text: 'All stock details', icon: Boxes },
  { id: 'cash-transfer', title: 'Cash Transfer Reports', text: 'View date-wise cash transfer reports', icon: ArrowRightLeft },
  { id: 'cashbook', title: 'Cashbook Reports', text: 'Daily transaction tracking', icon: BookOpen },
];
