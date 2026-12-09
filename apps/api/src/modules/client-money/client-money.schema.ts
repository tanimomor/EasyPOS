import { CLIENT_MONEY_DIRECTIONS } from '@easypos/shared';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { clients } from '../clients/client.schema';
import { tenants } from '../tenants/tenant.schema';

/** A payment to a client or a receive from one. Rows are only added; the client's account line is added with it. */
export const clientMoney = pgTable(
  'client_money',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    direction: text('direction', { enum: CLIENT_MONEY_DIRECTIONS }).notNull(),
    seq: integer('seq').notNull(),
    invoiceNo: text('invoice_no').notNull(),
    date: text('date').notNull(),
    clientId: uuid('client_id').notNull().references(() => clients.id, { onDelete: 'restrict' }),
    clientCode: text('client_code').notNull(),
    clientName: text('client_name').notNull(),
    mobile: text('mobile').notNull().default(''),
    payMode: text('pay_mode').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    discount: bigint('discount', { mode: 'number' }).notNull().default(0),
    remarks: text('remarks').notNull().default(''),
    sms: boolean('sms').notNull().default(false),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('client_money_tenant_dir_seq_uq').on(t.tenantId, t.direction, t.seq),
    index('client_money_tenant_dir_date_idx').on(t.tenantId, t.direction, t.date),
    index('client_money_tenant_client_idx').on(t.tenantId, t.clientId),
  ],
);
