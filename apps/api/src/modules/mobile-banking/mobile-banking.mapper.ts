import type { MbEntryDto, MbPersonDto, MbServiceDto } from '@easypos/shared';
import type { MbEntryRow } from './mb-entry.repository';
import type { MbPersonRow } from './mb-person.repository';
import type { MbServiceRow } from './mb-service.repository';

export const toMbServiceDto = (row: MbServiceRow): MbServiceDto => ({
  id: row.id,
  name: row.name,
  type: row.type,
  number: row.number,
  opening: row.opening,
  openingDate: row.openingDate,
  order: row.order,
  active: row.active,
  createdAt: row.createdAt.toISOString(),
});

export const toMbEntryDto = (row: MbEntryRow): MbEntryDto => ({
  id: row.id,
  invoice: row.invoice,
  at: row.at,
  type: row.type,
  serviceId: row.serviceId,
  service: row.service,
  party: row.party,
  amount: row.amount,
  profit: row.profit,
  cash: row.cash,
  serviceDelta: row.serviceDelta,
  due: row.due,
  refNo: row.refNo,
  note: row.note,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toMbPersonDto = (row: MbPersonRow): MbPersonDto => ({
  id: row.id,
  name: row.name,
  mobile: row.mobile,
  kind: row.kind,
  amount: row.amount,
  lastEntry: row.lastEntry,
  active: row.active,
  createdAt: row.createdAt.toISOString(),
});
