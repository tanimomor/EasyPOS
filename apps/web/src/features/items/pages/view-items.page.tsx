import { Barcode, Plus, RefreshCw, Search, SquarePen, Printer, ListFilter } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatNumber } from '@/shared/lib/format';
import { usePaged } from '@/shared/lib/use-paged';
import { Button, ButtonLink } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { CheckChip } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { nameOf, useGroups } from '../groups-store';
import { productsApi } from '../items-api';
import { useLabelDesignStore } from '../label-design-store';
import { printRoll, type Label } from '../label';
import type { FlagName, Item } from '../types';

const SHOW_ONLY: Array<[FlagName, string]> = [
  ['active', 'Active'],
  ['expireDate', 'Expire Date'],
  ['warranty', 'Warranty'],
  ['nonCountStock', 'Non Count Stock'],
  ['imei', 'IMEI'],
  ['yard', 'Yard'],
  ['color', 'Color'],
];

/** Product List: the server pages it and does the searching, so a shop with thousands of items stays fast. */
export function ViewItemsPage() {
  const navigate = useNavigate();
  const { categories, departments, subcategories, suppliers } = useGroups();
  const [flags, setFlags] = useState<FlagName[]>([]);
  const table = usePaged<Item>((p) => productsApi.list({ page: p.page, limit: p.limit, search: p.search, flags }), [flags]);

  const showAll = () => {
    setFlags([]);
    table.setSearch('', true);
  };

  const printLabel = async (item: Item) => {
    const store = useLabelDesignStore.getState();
    if (store.status !== 'ready') await store.load();
    const design = useLabelDesignStore.getState().design;
    if (!design) return toastError('The label design could not be loaded. Try again.');
    const label: Label = { code: item.code, name: item.name, price: item.salesPrice, department: nameOf(departments, item.departmentId), variant: '', footer: '' };
    if (!printRoll([label], design, { width: 38, height: 25 })) toastError('The browser blocked the print window. Allow pop-ups for this page.');
  };

  const columns: Column<Item>[] = [
    { header: '#', cell: (_i, n) => <span className="muted">{n + 1}</span> },
    {
      header: 'Item Name',
      cell: (i) => (
        <span className="item-name">
          {i.imageUrl && <img src={i.imageUrl} alt="" loading="lazy" />}
          {i.name}
        </span>
      ),
    },
    { header: 'Item Code', cell: (i) => <span className="code">{i.code}</span> },
    { header: 'Purchase Price', cell: (i) => <span className="muted">{formatNumber(i.purchasePrice)}</span> },
    { header: 'Sales Price', cell: (i) => <span className="muted">{formatNumber(i.salesPrice)}</span> },
    { header: 'Category', cell: (i) => <span className="muted">{nameOf(categories, i.categoryId)}</span> },
    { header: 'Sub Category', cell: (i) => <span className="muted">{nameOf(subcategories, i.subcategoryId)}</span> },
    { header: 'Purchase From', cell: (i) => <span className="muted">{nameOf(suppliers, i.supplierId)}</span> },
    { header: 'Department', cell: (i) => <span className="muted">{nameOf(departments, i.departmentId)}</span> },
    { header: 'Entry', cell: (i) => <span className="muted">{i.entry}</span> },
    {
      header: 'Actions',
      cell: (i) => (
        <div className="table-actions">
          <Button small icon={<SquarePen size={16} />} aria-label={`Edit ${i.name}`} onClick={() => navigate(`/inventory/item/add-item?id=${i.id}`)} />
          <Button small icon={<Printer size={16} />} aria-label={`Print the label of ${i.name}`} onClick={() => void printLabel(i)} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Product List"
        description="Manage your products"
        actions={
          <>
            <ButtonLink to="/inventory/item/barcode-generator" icon={<Barcode size={16} />}>
              Generate Barcode
            </ButtonLink>
            <ButtonLink variant="primary" to="/inventory/item/add-item" icon={<Plus size={16} />}>
              Add Product
            </ButtonLink>
          </>
        }
      />
      <div className="stack">
        <Card
          className="filters"
          title={
            <span className="row">
              <Search size={16} aria-hidden="true" /> Search
            </span>
          }
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              table.setSearch(table.search, true);
            }}
          >
            <div className="filters__row">
              <input
                className="input"
                value={table.search}
                placeholder="Name / Code / Category / Company"
                aria-label="Search by name, code, category or company"
                onChange={(e) => table.setSearch(e.target.value)}
              />
              <Button variant="primary" type="submit" icon={<Search size={16} />}>
                Search
              </Button>
              <Button variant="brand-outline" icon={<ListFilter size={16} />} onClick={showAll}>
                Show All
              </Button>
              <Button variant="outline" icon={<RefreshCw size={16} />} onClick={showAll}>
                Reset
              </Button>
            </div>
            <div className="show-only">
              <span>Show only:</span>
              {SHOW_ONLY.map(([flag, label]) => (
                <CheckChip key={flag} label={label} checked={flags.includes(flag)} onChange={(e) => setFlags(e.target.checked ? [...flags, flag] : flags.filter((f) => f !== flag))} />
              ))}
            </div>
          </form>
        </Card>
        <DataTable
          columns={columns}
          rows={table.rows}
          rowKey={(i) => i.id}
          empty={table.search || flags.length ? 'No item matches' : 'No items yet. Press Add Product to add the first one.'}
          remote={{ ...table, onPage: table.setPage, onSize: table.setSize, onSearch: table.setSearch, onRetry: table.reload }}
        />
      </div>
    </>
  );
}
