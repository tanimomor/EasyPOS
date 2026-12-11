import {
  Banknote,
  Boxes,
  CalendarCheck,
  CreditCard,
  FileText,
  Landmark,
  Package,
  ShoppingBag,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Truck,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';

interface Shortcut {
  label: string;
  path: string;
  icon: LucideIcon;
}

/** The 19 shortcuts the "Add" button opens, each to an "add new X" screen that already exists. */
const SHORTCUTS: Shortcut[] = [
  { label: 'Sales', path: '/sales/add', icon: ShoppingCart },
  { label: 'Purchase', path: '/purchase/add', icon: ShoppingBag },
  { label: 'Client Receive', path: '/client/receive', icon: Wallet },
  { label: 'Client Payment', path: '/client/payment', icon: CreditCard },
  { label: 'Expense', path: '/accounts/add-expense', icon: TrendingDown },
  { label: 'Add Item', path: '/inventory/item/add-item', icon: Package },
  { label: 'Sales Return', path: '/sales/return', icon: ShoppingCart },
  { label: 'Purchase Return', path: '/purchase/return', icon: ShoppingBag },
  { label: 'Damage', path: '/others/damage-entry', icon: Boxes },
  { label: 'Client Entry', path: '/client/add', icon: User },
  { label: 'Transfer', path: '/others/transfer-entry', icon: Truck },
  { label: 'Sales Delivery', path: '/sales/delivery', icon: Truck },
  { label: 'Sales Order', path: '/sales/order', icon: FileText },
  { label: 'Quotation', path: '/others/quotation-entry', icon: FileText },
  { label: 'Income', path: '/accounts/add-income', icon: TrendingUp },
  { label: 'Payment Salary', path: '/employee/payment-salary', icon: Banknote },
  { label: 'Bank Payment', path: '/bank/payment', icon: Landmark },
  { label: 'Attendance', path: '/employee/attendance', icon: CalendarCheck },
  { label: 'Cash Opening', path: '/others/mobile-banking/wallet-setup', icon: Wallet },
];

/** The grid the topbar's "Add" button opens: shortcuts to the "add new X" screens, nothing new to build. */
export function AddMenu({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div ref={ref} className="add-menu" role="menu" aria-label="Quick add">
      {SHORTCUTS.map((s) => (
        <button
          key={s.label}
          type="button"
          role="menuitem"
          className="add-menu__tile"
          onClick={() => {
            onClose();
            navigate(s.path);
          }}
        >
          <s.icon size={20} aria-hidden="true" />
          <span>{s.label}</span>
        </button>
      ))}
    </div>
  );
}
