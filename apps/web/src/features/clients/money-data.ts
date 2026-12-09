import { createCollection } from '@/shared/lib/local-collection';

/** Client Payment, Client Receive and Shop Visit are kept in the browser until their API exists; this file is the only place to change. */

/** Money paid to a client (a supplier) or received from one. */
export type ClientMoney = {
  id: string;
  invoice: string;
  date: string;
  clientId: string;
  clientCode: string;
  clientName: string;
  mobile: string;
  payMode: string;
  amount: number | '';
  discount: number | '';
  remarks: string;
  sms: boolean;
  entry: string;
};
export const clientPayments = createCollection<ClientMoney>('client-payments');
export const clientReceives = createCollection<ClientMoney>('client-receives');

export type ShopVisit = {
  id: string;
  visitDate: string;
  clientType: string;
  clientCode: string;
  name: string;
  mobile: string;
  address: string;
  visitedBy: string;
  followUp: string;
  purpose: string;
  remarks: string;
};
export const shopVisits = createCollection<ShopVisit>('shop-visits');

export const MONEY_PAY_MODES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'];
