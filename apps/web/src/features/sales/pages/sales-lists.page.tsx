import { CircleCheck, DollarSign } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import { ButtonLink, Button } from '@/shared/ui/button';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { col, DocListPage, qtyOf, useTradeStore } from '@/features/trade';

export const SalesOrderListPage = () => (
  <DocListPage
    kind="sales-order"
    title="Sales Order List"
    description="Manage your sales orders efficiently."
    brandTitle
    addLabel="Add Order"
    addTo="/sales/order"
    placeholder="Ino / Name / Mobile"
    columns={() => [col.index(), col.text('Name', (d) => d.clientName), col.date(), col.ref(), col.muted('Address', (d) => d.address), col.muted('Mobile', (d) => d.mobile), col.money('Total', (d) => d.total), col.status(), col.entry()]}
  />
);

export const SalesListPage = () => (
  <DocListPage
    kind="sale"
    title="Sales List"
    description="Manage your sales efficiently."
    brandTitle
    breadcrumb={[{ label: 'Dashboard', to: '/sales/dashboard' }, { label: 'Sales List' }]}
    addLabel="Add Sales"
    addTo="/sales/add"
    placeholder="Ino / Name / Mobile"
    filter={(d) => d.status !== 'Hold'}
    columns={() => [
      col.index(),
      col.text('Name', (d) => d.clientName),
      col.date(),
      col.ref(),
      col.qty('Sales Quantity', qtyOf),
      col.money('Total', (d) => d.total),
      col.money('Net', (d) => d.net),
      col.money('Receive', (d) => d.cash),
      col.money('Due', (d) => d.due),
      col.status(),
      col.entry(),
    ]}
  />
);

/** Sales waiting to be handed over. */
export function SalesDeliveryPage() {
  const markDelivered = useTradeStore((s) => s.markDelivered);
  return (
    <DocListPage
      kind="sale"
      title="Pending Sales Deliveries"
      description="Track and manage all pending deliveries with ease."
      brandTitle
      breadcrumb={[{ label: 'Dashboard', to: '/sales/dashboard' }, { label: 'Sales Delivery List' }]}
      addLabel="New Sales"
      addTo="/sales/add"
      placeholder="Invoice / Name / Code / Mobile / Address"
      showAll
      reset
      filter={(d) => d.status !== 'Hold' && !d.delivered}
      badges={(rows, all) => (
        <div className="lf__badges">
          <span className="badge badge--held">Showing {Math.min(rows.length, 100)}</span>
          <span className="badge badge--held">
            Total Pending {all.filter((d) => d.kind === 'sale' && d.status !== 'Hold' && !d.delivered).length} — Use Search / Date Filter / Show All To See The Rest
          </span>
        </div>
      )}
      columns={() => [
        col.index(),
        col.text('Name', (d) => d.clientName),
        col.date(),
        col.qty('Sales Quantity', qtyOf),
        col.money('Total', (d) => d.total),
        col.money('Due', (d) => d.due),
        col.muted('Address', (d) => d.address),
        col.muted('Mobile', (d) => d.mobile),
        col.entry(),
      ]}
      rowActions={(d) => (
        <>
          <Button small icon={<DollarSign size={16} />} aria-label={`Receive the due of ${d.invoiceNo}`} onClick={() => notInDesign('Client Receive')} />
          <Button
            small
            icon={<CircleCheck size={16} />}
            aria-label={`Mark ${d.invoiceNo} delivered`}
            onClick={() => {
              const r = markDelivered(d.id);
              if (r.ok) toast(`${d.invoiceNo} is delivered.`);
              else toastError(r.error);
            }}
          />
        </>
      )}
    />
  );
}

export const DeliveredListPage = () => (
  <DocListPage
    kind="sale"
    title="Completed Deliveries"
    description="Review all sales orders that have been successfully delivered to customers."
    brandTitle
    breadcrumb={[{ label: 'Dashboard', to: '/sales/dashboard' }, { label: 'Sales Delivery List' }]}
    addLabel=""
    addTo=""
    action={
      <ButtonLink variant="primary" to="/sales/delivery" icon={<ArrowLeft size={16} />}>
        Back to pending for delivery list
      </ButtonLink>
    }
    placeholder=""
    noFilters
    noView
    filter={(d) => d.status !== 'Hold' && d.delivered}
    columns={() => [
      col.index(),
      col.text('Name', (d) => d.clientName),
      col.date(),
      col.ref(),
      col.qty('Sales Quantity', qtyOf),
      col.money('Total', (d) => d.total),
      col.muted('Address', (d) => d.address),
      col.muted('Mobile', (d) => d.mobile),
      { header: 'Status', cell: () => <span className="muted">Delivered</span> },
      col.entry(),
    ]}
  />
);

export const SalesReturnedListPage = () => (
  <DocListPage
    kind="sales-return"
    title="Sales Returns Overview"
    description="Sales returned by customers."
    brandTitle
    addLabel="Return Sales"
    addTo="/sales/return"
    placeholder="Ino / Name / Mobile"
    columns={() => [
      col.index(),
      col.text('Customer Name', (d) => d.clientName),
      col.ref('Invoice No'),
      col.date(),
      col.muted('Customer ID', (d) => d.clientId),
      col.qty('Total Quantity', (d) => d.lines.reduce((a, l) => a + l.qty + l.damageQty, 0)),
      col.money('Total Amount', (d) => d.total),
      col.entry(),
    ]}
  />
);

