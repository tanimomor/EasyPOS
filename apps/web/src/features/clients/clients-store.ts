import { create } from 'zustand';
import { isoDate } from '@/shared/lib/format';
import { fail, ok, type Result } from '@/shared/lib/result';
import { CLIENTS, FIRST_NEW_CARD_NUMBER, FIRST_NEW_CLIENT_NUMBER, ROADS } from './mock-data';
import type { Client, ClientType, LedgerEntry, MembershipCard, Named } from './types';

export interface ClientDraft {
  name: string;
  type: ClientType | '';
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
}

export interface CardDraft {
  cardNo: string;
  date: string;
  clientId: string;
  discount: number;
  remarks: string;
  expires: string;
}

interface Data {
  clients: Client[];
  roads: Named[];
  ledger: LedgerEntry[];
  cards: MembershipCard[];
  nextClientNumber: number;
  nextCardNumber: number;
  idCounter: number;
}

interface Actions {
  nextClientId: () => string;
  nextCardNo: () => string;
  addClient: (draft: ClientDraft) => Result<Client>;
  addRoad: (name: string) => Result<Named>;
  renameRoad: (id: string, name: string) => Result;
  removeRoad: (id: string) => Result;
  /** Purchases, sales, returns and payments add their lines here. */
  addLedger: (entry: Omit<LedgerEntry, 'id'>) => void;
  addCard: (draft: CardDraft) => Result<MembershipCard>;
}

export type ClientsState = Data & Actions;

const ym = () => isoDate().slice(0, 7).replace('-', '');

export const initialData = (): Data => ({
  clients: structuredClone(CLIENTS),
  roads: structuredClone(ROADS),
  ledger: [],
  cards: [],
  nextClientNumber: FIRST_NEW_CLIENT_NUMBER,
  nextCardNumber: FIRST_NEW_CARD_NUMBER,
  idCounter: 1000,
});

/** What the client owes us now: the opening balance plus every line of the account. Negative: we owe them. */
export const balanceOf = (s: Pick<Data, 'clients' | 'ledger'>, clientId: string) => {
  const c = s.clients.find((x) => x.id === clientId);
  if (!c) return 0;
  return c.opening + s.ledger.filter((l) => l.clientId === clientId).reduce((sum, l) => sum + l.amount, 0);
};

export const useClientsStore = create<ClientsState>((set, get) => ({
  ...initialData(),

  nextClientId: () => `C-${ym()}.${get().nextClientNumber}.18.12`,
  nextCardNo: () => `CD-${ym()}.${get().nextCardNumber}.18`,

  addClient: (d) => {
    const s = get();
    if (!d.name.trim()) return fail('Client Name is required.');
    if (!d.type) return fail('Client Type is required.');
    if (!d.mobile.trim()) return fail('Mobile is required.');
    if (!/^\+?[0-9]{6,15}$/.test(d.mobile.trim())) return fail('Mobile must be 6 to 15 digits.');
    if (d.opening < 0 || d.creditLimit < 0) return fail('Opening Balance and Credit Limit must be zero or more.');
    const client: Client = {
      ...d,
      type: d.type,
      category: d.type === 'Supplier' ? '' : d.category,
      name: d.name.trim(),
      mobile: d.mobile.trim(),
      id: s.nextClientId(),
      entry: 'Demo',
    };
    set({ clients: [client, ...s.clients], nextClientNumber: s.nextClientNumber + 1 });
    return ok(client);
  },

  addRoad: (name) => {
    const clean = name.trim();
    if (!clean) return fail('Road is required.');
    if (get().roads.some((r) => r.name.toLowerCase() === clean.toLowerCase())) return fail(`${clean} already exists.`);
    const road = { id: `road${get().idCounter}`, name: clean };
    set((s) => ({ roads: [road, ...s.roads], idCounter: s.idCounter + 1 }));
    return ok(road);
  },

  renameRoad: (id, name) => {
    const clean = name.trim();
    if (!clean) return fail('Road is required.');
    if (get().roads.some((r) => r.id !== id && r.name.toLowerCase() === clean.toLowerCase())) return fail(`${clean} already exists.`);
    set((s) => ({ roads: s.roads.map((r) => (r.id === id ? { ...r, name: clean } : r)) }));
    return ok(undefined);
  },

  removeRoad: (id) => {
    const used = get().clients.filter((c) => c.roadId === id).length;
    if (used > 0) return fail(`Road is used by ${used} client${used === 1 ? '' : 's'}, so it cannot be deleted.`);
    set((s) => ({ roads: s.roads.filter((r) => r.id !== id) }));
    return ok(undefined);
  },

  addLedger: (entry) => set((s) => ({ ledger: [...s.ledger, { ...entry, id: `lg${s.idCounter}` }], idCounter: s.idCounter + 1 })),

  addCard: (d) => {
    const s = get();
    if (!d.clientId) return fail('Choose the customer this card is issued to.');
    if (!d.cardNo.trim()) return fail('Card Number is required.');
    if (!d.date) return fail('Date is required.');
    if (!(d.discount >= 1 && d.discount <= 100)) return fail('Discount must be between 1 and 100.');
    if (d.expires && d.expires < d.date) return fail('The expiry date is before the card date.');
    if (s.cards.some((c) => c.cardNo.toLowerCase() === d.cardNo.trim().toLowerCase())) return fail(`The card number ${d.cardNo.trim()} is already used.`);
    const card: MembershipCard = { ...d, cardNo: d.cardNo.trim(), id: `card${s.idCounter}` };
    const generated = card.cardNo === s.nextCardNo();
    set({ cards: [card, ...s.cards], idCounter: s.idCounter + 1, nextCardNumber: generated ? s.nextCardNumber + 1 : s.nextCardNumber });
    return ok(card);
  },
}));

export const resetClientsStore = () => useClientsStore.setState({ ...initialData() });

export const isCustomer = (c: Client) => c.type !== 'Supplier';
export const isSupplier = (c: Client) => c.type !== 'Customer';

/** The clients a screen may offer: customers (also "Both") for sales, suppliers (also "Both") for purchases. */
export const clientsOf = (clients: Client[], kind: 'customer' | 'supplier') => clients.filter((c) => c.active && (kind === 'customer' ? isCustomer(c) : isSupplier(c)));
