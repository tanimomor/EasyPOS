export type ClientType = 'Customer' | 'Supplier' | 'Both';

export interface Named {
  id: string;
  name: string;
}

export interface Client {
  id: string;
  name: string;
  type: ClientType;
  /** Customer or Both only. */
  category: string;
  mobile: string;
  address: string;
  opening: number;
  creditLimit: number;
  district: string;
  thana: string;
  marketer: string;
  roadId: string;
  note: string;
  active: boolean;
  entry: string;
  bank: string;
  contactPerson: string;
  birthDate: string;
}

/**
 * One line of a client's account. `amount` is what the client now owes us more (a sale)
 * or less (a payment, a return); a supplier's purchase is negative. Nobody types a balance:
 * it is the opening balance plus these lines, and lines are only ever added.
 */
export interface LedgerEntry {
  id: string;
  clientId: string;
  date: string;
  kind: 'sale' | 'sale-return' | 'receipt' | 'purchase' | 'purchase-return' | 'payment';
  ref: string;
  amount: number;
}

export interface MembershipCard {
  id: string;
  cardNo: string;
  date: string;
  clientId: string;
  discount: number;
  remarks: string;
  /** "YYYY-MM-DD", or empty for a card that never expires. */
  expires: string;
}
