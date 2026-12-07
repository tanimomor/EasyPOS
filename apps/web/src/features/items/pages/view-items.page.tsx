import { Barcode, Plus, RefreshCw, Search, SquarePen, Printer, ListFilter } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatNumber } from '@/shared/lib/format';
import { Button, ButtonLink } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { CheckChip } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { notInDesign, toastError } from '@/shared/ui/toast';
import { printRoll, type Label } from '../label';
import { nameOf, useItemsStore } from '../items-store';
import type { Item } from '../types';

const SHOW_ONLY = [
  ['active', 'Active'],
  ['expireDate', 'Expire Date'],
  ['warranty', 'Warranty'],
  ['nonCountStock', 'Non Count Stock'],
  ['imei', 'IMEI'],
  ['yard', 'Yard'],
  ['color', 'Color'],
] as const;
type Flag = (typeof SHOW_ONLY)[number][0];

export function ViewItemsPage() {
  const navigate = useNavigate();
  const { items, categories, departments, companies, labelDesign } = useItemsStore();
  const [text, setText] = useState('');
  const [flags, setFlags] = useState<Flag[]>([]);
  const [applied, setApplied] = useState<{ text: string; flags: Flag[] }>({ text: '', flags: [] });
  // A new key starts the table again from page one, with its own search emptied.
  const [tableKey, setTableKey] = useState(0);

  const rows = useMemo(() => {
    const q = applied.text.trim().toLowerCase();
    return items.filter((i) => {
      if (!applied.flags.every((f) => i[f])) return false;
      if (!q) return true;
      return [i.name, i.code, nameOf(categories, i.categoryId), nameOf(companies, i.companyId)].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, categories, companies, applied]);

  const search = () => setApplied({ text, flags });
  const showAll = () => {
    setText('');
    setFlags([]);
    setApplied({ text: '', flags: [] });
    setTableKey((k) => k + 1);
  };
  const reset = () => {
    showAll();
  };

  const printLabel = (item: Item) => {
    const label: Label = { code: item.code, name: item.name, price: item.salesPrice, department: nameOf(departments, item.departmentId), variant: '', footer: '' };
    if (!printRoll([label], labelDesign, { width: 38, height: 25 })) toastError('The browser blocked the print window. Allow pop-ups for this page.');
  };

  const columns: Column<Item>[] = [
    { header: '#', cell: (_i, n) => <span className="muted">{n + 1}</span> },
    { header: 'Item Name', cell: (i) => i.name, text: (i) => i.name },
    { header: 'Item Code', cell: (i) => <span className="code">{i.code}</span>, text: (i) => i.code },
    { header: 'Purchase Price', cell: (i) => <span className="muted">{formatNumber(i.purchasePrice)}</span> },
    { header: 'Sales Price', cell: (i) => <span className="muted">{formatNumber(i.salesPrice)}</span> },
    { header: 'Category', cell: (i) => <span className="muted">{nameOf(categories, i.categoryId)}</span>, text: (i) => nameOf(categories, i.categoryId) },
    { header: 'Department', cell: (i) => <span className="muted">{nameOf(departments, i.departmentId)}</span>, text: (i) => nameOf(departments, i.departmentId) },
    { header: 'Entry', cell: (i) => <span className="muted">{i.entry}</span> },
    {
      header: 'Actions',
      cell: (i) => (
        <div className="table-actions">
          <Button small icon={<SquarePen size={16} />} aria-label={`Edit ${i.name}`} onClick={() => navigate(`/inventory/item/add-item?id=${i.id}`)} />
          <Button small icon={<Printer size={16} />} aria-label={`Print the label of ${i.name}`} onClick={() => printLabel(i)} />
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
              search();
            }}
          >
            <div className="filters__row">
              <input
                className="input"
                value={text}
                placeholder="Name / Code / Category / Company"
                aria-label="Search by name, code, category or company"
                onChange={(e) => setText(e.target.value)}
              />
              <Button variant="primary" type="submit" icon={<Search size={16} />}>
                Search
              </Button>
              <Button variant="brand-outline" icon={<ListFilter size={16} />} onClick={showAll}>
                Show All
              </Button>
              <Button variant="outline" icon={<RefreshCw size={16} />} onClick={reset}>
                Reset
              </Button>
            </div>
            <div className="show-only">
              <span>Show only:</span>
              {SHOW_ONLY.map(([flag, label]) => (
                <CheckChip
                  key={flag}
                  label={label}
                  checked={flags.includes(flag)}
                  onChange={(e) => setFlags(e.target.checked ? [...flags, flag] : flags.filter((f) => f !== flag))}
                />
              ))}
            </div>
          </form>
        </Card>
        <DataTable key={tableKey} columns={columns} rows={rows} rowKey={(i) => i.id} empty="No item matches" />
      </div>
    </>
  );
}
