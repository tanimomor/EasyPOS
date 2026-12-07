import type { ClientDto, MembershipCardDto, RoadDto } from '@easypos/shared';
import type { CardRow, ClientRow, RoadRow } from './client.repository';

export const toClientDto = (row: ClientRow, entries: number): ClientDto => ({
  id: row.id,
  code: row.code,
  name: row.name,
  type: row.type,
  category: row.category,
  mobile: row.mobile,
  address: row.address,
  openingBalance: row.openingBalance,
  creditLimit: row.creditLimit,
  district: row.district,
  thana: row.thana,
  marketer: row.marketer,
  roadId: row.roadId,
  note: row.note,
  active: row.active,
  bank: row.bank,
  contactPerson: row.contactPerson,
  birthDate: row.birthDate,
  balance: row.openingBalance + entries,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toRoadDto = (row: RoadRow): RoadDto => ({ id: row.id, name: row.name });

export const toCardDto = (row: CardRow): MembershipCardDto => ({
  id: row.id,
  cardNo: row.cardNo,
  date: row.date,
  clientId: row.clientId,
  discount: row.discount,
  remarks: row.remarks,
  expires: row.expires,
});
