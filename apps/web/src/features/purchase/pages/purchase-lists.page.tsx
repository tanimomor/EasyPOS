import { col, DocListPage, qtyOf } from '@/features/trade';

export const PurchaseOrderListPage = () => (
  <DocListPage
    kind="purchase-order"
    title="Purchase Order List"
    description="Manage your purchase orders efficiently."
    brandTitle
    addLabel="Add Order"
    addTo="/purchase/order"
    placeholder="Ino / Name / Mobile"
    submitLabel="Filter by Date"
    or
    columns={() => [col.index(), col.text('Name', (d) => d.clientName), col.date(), col.ref(), col.muted('Address', (d) => d.address), col.muted('Mobile', (d) => d.mobile), col.money('Total', (d) => d.total), col.status(), col.entry()]}
  />
);

export const PurchaseListPage = () => (
  <DocListPage
    kind="purchase"
    title="Purchase List"
    description="Manage your purchases efficiently."
    brandTitle
    addLabel="Add Purchase"
    addTo="/purchase/add"
    placeholder="Ino / Name / Mobile"
    columns={(all) => [
      col.index(),
      col.text('Name', (d) => d.clientName),
      col.date(),
      col.ref(),
      col.qty('Order Quantity', (d) => (d.orderId ? qtyOf(all.find((o) => o.id === d.orderId) ?? d) : 0)),
      col.qty('Purchase Quantity', qtyOf),
      col.money('Total', (d) => d.total),
      col.money('Total Billing Amount', (d) => d.billingTotal),
      col.entry(),
    ]}
  />
);

export const PurchaseReturnedListPage = () => (
  <DocListPage
    kind="purchase-return"
    title="Returned Purchase List"
    description="Purchases returned to suppliers."
    brandTitle
    addLabel="Return Purchase"
    addTo="/purchase/return"
    placeholder="Ino / Name / Mobile"
    columns={() => [
      col.index(),
      col.text('Supplier Name', (d) => d.clientName),
      col.ref('Invoice No'),
      col.date(),
      col.muted('Supplier ID', (d) => d.clientId),
      col.qty('Total Quantity', (d) => d.lines.reduce((a, l) => a + l.qty + l.damageQty, 0)),
      col.money('Total Amount', (d) => d.total),
      col.entry(),
    ]}
  />
);
