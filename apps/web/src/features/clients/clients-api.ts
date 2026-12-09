import type { ClientMoneyDto, CreateClientMoneyDto, CreateShopVisitDto, ClientDto, MembershipCardRowDto, ClientStatsDto, MembershipCardDto, NextInvoiceDto, Page, RoadDto, ShopVisitDto, UpdateShopVisitDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { toPoisha, toTaka } from '@/shared/lib/money';
import type { Client, ClientDraft, ClientType } from './types';

const TYPE_LABEL = { customer: 'Customer', supplier: 'Supplier', both: 'Both' } as const satisfies Record<ClientDto['type'], ClientType>;

export const clientOf = (d: ClientDto): Client => ({
  id: d.id,
  code: d.code,
  name: d.name,
  type: TYPE_LABEL[d.type],
  category: d.category,
  mobile: d.mobile,
  address: d.address,
  opening: toTaka(d.openingBalance),
  creditLimit: toTaka(d.creditLimit),
  district: d.district,
  thana: d.thana,
  marketer: d.marketer,
  roadId: d.roadId ?? '',
  note: d.note,
  active: d.active,
  bank: d.bank,
  contactPerson: d.contactPerson,
  birthDate: d.birthDate,
  balance: toTaka(d.balance),
  entry: d.entry,
});

export interface ClientQuery {
  page: number;
  limit: number;
  search?: string;
  kind?: 'customer' | 'supplier';
  district?: string;
  thana?: string;
  roadId?: string;
  active?: boolean;
  sort?: 'newest' | 'due';
}

export const clientsApi = {
  list: async (q: ClientQuery) => {
    const p = await http.get<Page<ClientDto>>('/clients', { ...q });
    return { ...p, items: p.items.map(clientOf) };
  },
  get: async (id: string) => clientOf(await http.get<ClientDto>(`/clients/${id}`)),
  nextCode: async () => (await http.get<NextInvoiceDto>('/clients/next-code')).invoiceNo,
  stats: () => http.get<ClientStatsDto>('/clients/stats'),
  create: async (d: ClientDraft) =>
    clientOf(
      await http.post<ClientDto>('/clients', {
        name: d.name,
        type: d.type ? d.type.toLowerCase() : undefined,
        category: d.category,
        mobile: d.mobile,
        address: d.address,
        openingBalance: toPoisha(d.opening),
        creditLimit: toPoisha(d.creditLimit),
        district: d.district,
        thana: d.thana,
        marketer: d.marketer,
        roadId: d.roadId || null,
        note: d.note,
        active: d.active,
        bank: d.bank,
        contactPerson: d.contactPerson,
        birthDate: d.birthDate,
      }),
    ),
  nextCardNo: async () => (await http.get<NextInvoiceDto>('/clients/cards/next-no')).invoiceNo,
  listCards: (q: { page: number; limit: number; search?: string }) => http.get<Page<MembershipCardRowDto>>('/clients/cards', { ...q }),
  createCard: (card: { cardNo: string; date: string; clientId: string; discount: number; remarks: string; expires: string }) =>
    http.post<MembershipCardDto>('/clients/cards', card),
};

export const roadsApi = {
  list: () => http.get<RoadDto[]>('/clients/roads'),
  create: (name: string) => http.post<RoadDto>('/clients/roads', { name }),
  rename: (id: string, name: string) => http.patch<RoadDto>(`/clients/roads/${id}`, { name }),
  remove: (id: string) => http.delete(`/clients/roads/${id}`),
};

export interface MoneyQuery {
  page: number;
  limit: number;
  search?: string;
  from?: string;
  to?: string;
}

/** Client Payment and Client Receive: the same two routes under two names. */
const moneyApi = (path: 'client-payments' | 'client-receives') => ({
  list: (q: MoneyQuery) => http.get<Page<ClientMoneyDto>>(`/${path}`, { ...q }),
  nextInvoice: async () => (await http.get<NextInvoiceDto>(`/${path}/next-invoice`)).invoiceNo,
  create: (d: CreateClientMoneyDto) => http.post<ClientMoneyDto>(`/${path}`, d),
});
export const clientPaymentsApi = moneyApi('client-payments');
export const clientReceivesApi = moneyApi('client-receives');

export const shopVisitsApi = {
  list: (page: number, limit: number) => http.get<Page<ShopVisitDto>>('/shop-visits', { page, limit }),
  create: (d: CreateShopVisitDto) => http.post<ShopVisitDto>('/shop-visits', d),
  update: (id: string, d: UpdateShopVisitDto) => http.patch<ShopVisitDto>(`/shop-visits/${id}`, d),
  remove: (id: string) => http.delete(`/shop-visits/${id}`),
};
