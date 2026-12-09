import { createCollection } from '@/shared/lib/local-collection';

/** Shop Visit is kept in the browser until its API exists; this file is the only place to change. Client Payment and Client Receive use the API. */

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
