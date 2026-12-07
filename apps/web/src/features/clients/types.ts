export type ClientType = 'Customer' | 'Supplier' | 'Both';

/** A customer or supplier as the screens use it: money in taka (the API keeps whole poisha). */
export interface Client {
  id: string;
  /** The "Client ID" people see, like C-202612.1.1. */
  code: string;
  name: string;
  type: ClientType;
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
  bank: string;
  contactPerson: string;
  birthDate: string;
  /** What they owe us (negative: we owe them). Worked out by the server. */
  balance: number;
  entry: string;
}

/** What the Client Entry form holds before it is saved. */
export type ClientDraft = Omit<Client, 'id' | 'code' | 'type' | 'balance' | 'entry'> & { type: ClientType | '' };

export const blankClient = (): ClientDraft => ({
  name: '',
  type: '',
  category: '',
  mobile: '',
  address: '',
  opening: 0,
  creditLimit: 0,
  district: '',
  thana: '',
  marketer: '',
  roadId: '',
  note: '',
  active: true,
  bank: '',
  contactPerson: '',
  birthDate: '',
});
