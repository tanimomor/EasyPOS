import { ChevronDown, ChevronUp, Download, List, Lock, Plus, Printer, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Check, Field, NumberInput, Select, TextInput } from '@/shared/ui/field';
import { GuideButtons } from '@/shared/ui/page-header';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { PictureField } from '../components/picture-field';
import { QuickAddModal } from '../components/quick-add-modal';
import { nameOf, useGroups } from '../groups-store';
import { productsApi, uploadPicture } from '../items-api';
import { useLabelDesignStore } from '../label-design-store';
import { printRoll } from '../label';
import type { Item, ItemDraft, NamedKind } from '../types';

const FLAGS = [
  ['active', 'Active'],
  ['expireDate', 'Expire Date?'],
  ['boxOrPack', 'Box or Pack?'],
  ['warranty', 'Warrenty Product?'],
  ['nonCountStock', 'Non Count Stock?'],
  ['imei', 'IMEI?'],
  ['yard', 'Yard?'],
  ['vehicle', 'Vehicle?'],
  ['color', 'Color Product?'],
] as const;

const blank = (code: string): ItemDraft => ({
  code,
  name: '',
  description: '',
  categoryId: '',
  companyId: '',
  departmentId: '',
  unitId: '',
  subcategoryId: '',
  supplierId: '',
  purchasePrice: 0,
  salesPrice: 0,
  wholesalePrice: 0,
  active: true,
  expireDate: false,
  boxOrPack: false,
  warranty: false,
  nonCountStock: false,
  imei: false,
  yard: false,
  vehicle: false,
  color: false,
  imageUrl: '',
});

const draftOf = (i: Item): ItemDraft => ({
  code: i.code, name: i.name, description: i.description, categoryId: i.categoryId, companyId: i.companyId, departmentId: i.departmentId, unitId: i.unitId, subcategoryId: i.subcategoryId, supplierId: i.supplierId,
  purchasePrice: i.purchasePrice, salesPrice: i.salesPrice, wholesalePrice: i.wholesalePrice, active: i.active, expireDate: i.expireDate, boxOrPack: i.boxOrPack,
  warranty: i.warranty, nonCountStock: i.nonCountStock, imei: i.imei, yard: i.yard, vehicle: i.vehicle, color: i.color, imageUrl: i.imageUrl,
});

const LISTS = [
  { kind: 'category', label: 'Category', field: 'categoryId', list: 'categories' },
  { kind: 'subcategory', label: 'Sub Category', field: 'subcategoryId', list: 'subcategories' },
  { kind: 'supplier', label: 'Purchase From', field: 'supplierId', list: 'suppliers' },
  { kind: 'company', label: 'Company', field: 'companyId', list: 'companies' },
  { kind: 'department', label: 'Department', field: 'departmentId', list: 'departments' },
  { kind: 'unit', label: 'Unit', field: 'unitId', list: 'units' },
] as const;

/** A new key starts the form again when the address changes between Add and Edit. */
export function AddItemPage() {
  const id = useSearchParams()[0].get('id') ?? '';
  return <AddItemForm key={id} />;
}

function AddItemForm() {
  const navigate = useNavigate();
  const groups = useGroups();
  // /add-item?id=... is the same form filled with that item (Edit in the item list).
  const editId = useSearchParams()[0].get('id');
  const [editing, setEditing] = useState<Item | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hasBarcode, setHasBarcode] = useState(false);
  const [draft, setDraft] = useState<ItemDraft>(() => blank(''));
  const [locked, setLocked] = useState<Record<NamedKind, boolean>>({ category: false, subcategory: false, company: false, department: false, unit: false, supplier: false });
  const [margin, setMargin] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [picture, setPicture] = useState<File | null>(null);
  const [adding, setAdding] = useState<NamedKind | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // A new item starts with the next generated code; an edit starts with the item itself.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (editId) {
          const item = await productsApi.get(editId);
          if (!alive) return;
          setEditing(item);
          setDraft(draftOf(item));
          if (item.imageUrl) setMoreOpen(true);
        } else {
          const code = await productsApi.nextCode();
          if (alive) setDraft((d) => ({ ...d, code }));
        }
        if (alive) setLoadState('ready');
      } catch (err) {
        if (!alive) return;
        setError(messageOf(err));
        setLoadState('error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [editId]);

  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setError('');
  };

  /** Typing a percent sets the sales price that far above the purchase price. */
  const applyMargin = (value: string, purchase = draft.purchasePrice) => {
    setMargin(value);
    const pct = Number(value);
    if (value !== '' && Number.isFinite(pct) && purchase > 0) set('salesPrice', Math.round(purchase * (1 + pct / 100) * 100) / 100);
  };

  const save = async (): Promise<Item | null> => {
    if (busy) return null;
    setBusy(true);
    try {
      let toSave = draft;
      if (picture) {
        toSave = { ...draft, imageUrl: await uploadPicture(picture) };
        // Kept in the form, so a refused save does not upload the same picture again.
        setDraft(toSave);
        setPicture(null);
      }
      const item = editing ? await productsApi.update(editing.id, toSave) : await productsApi.create(toSave);
      toast(`Item ${item.code} ${editing ? 'updated' : 'saved'}.`);
      if (editing) {
        navigate('/inventory/item/view-items');
        return item;
      }
      // A locked drop-down keeps its choice for the next item.
      const next = blank(await productsApi.nextCode().catch(() => ''));
      for (const l of LISTS) if (locked[l.kind]) next[l.field] = draft[l.field];
      setDraft(next);
      setMargin('');
      setHasBarcode(false);
      return item;
    } catch (err) {
      setError(messageOf(err));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const saveAndPrint = async () => {
    const item = await save();
    if (!item) return;
    const store = useLabelDesignStore.getState();
    if (store.status !== 'ready') await store.load();
    const design = useLabelDesignStore.getState().design;
    if (!design) return toastError('The label design could not be loaded, so nothing was printed.');
    const label = { code: item.code, name: item.name, price: item.salesPrice, department: nameOf(groups.departments, item.departmentId), variant: '', footer: '' };
    if (!printRoll([label], design, { width: 38, height: 25 })) toastError('The browser blocked the print window. Allow pop-ups for this page.');
  };

  if (loadState === 'loading') {
    return (
      <Card>
        <p role="status">Loading...</p>
      </Card>
    );
  }
  if (loadState === 'error') {
    return (
      <Card>
        <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
          {error}
        </p>
        <Button onClick={() => navigate('/inventory/item/view-items')}>Back to the list</Button>
      </Card>
    );
  }

  return (
    <>
      <header className="page-head">
        <div className="row" style={{ alignItems: 'baseline' }}>
          <h1 className="page-head__title page-head__title--brand">{editing ? 'Edit Item' : 'Add New Item'}</h1>
          <p className="page-head__sub">{editing ? `Change the details of ${editing.name}` : 'Fill out details to register a product'}</p>
          {!editing && (
            <Button variant="primary" small icon={<Download size={15} />} onClick={() => notInDesign('Import Items')}>
              Import Items
            </Button>
          )}
        </div>
        <div className="page-head__actions">
          <GuideButtons />
        </div>
      </header>

      <Card bodyClassName="stack">
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {!editing && (
          <Check
            label="If you have Barcode?"
            checked={hasBarcode}
            onChange={(e) => {
              setHasBarcode(e.target.checked);
              if (!e.target.checked) void productsApi.nextCode().then((c) => set('code', c));
              else set('code', '');
            }}
          />
          )}
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
            <Field label="Item Code/Barcode" required hint={editing ? 'To change the code use Item Barcode Change.' : undefined}>
              {(id) => <TextInput id={id} value={draft.code} readOnly={editing ? true : !hasBarcode} placeholder={hasBarcode ? 'Scan or type the barcode' : undefined} onChange={(e) => set('code', e.target.value)} />}
            </Field>
          </div>

          <div className="grid grid--2">
            <Field label="Item Name" required>
              {(id) => <TextInput id={id} value={draft.name} onChange={(e) => set('name', e.target.value)} />}
            </Field>
            <Field label="Description">
              {(id) => <TextInput id={id} value={draft.description} placeholder="Generated code will appear here" onChange={(e) => set('description', e.target.value)} />}
            </Field>
            {LISTS.map((l) => (
              <Field
                key={l.kind}
                label={l.label}
                required={l.kind !== 'subcategory' && l.kind !== 'supplier'}
                brandLabel={l.kind === 'category' || l.kind === 'department'}
                aside={
                  <button
                    type="button"
                    className="lock"
                    aria-pressed={locked[l.kind]}
                    aria-label={`Keep the ${l.label} for the next item`}
                    onClick={() => setLocked({ ...locked, [l.kind]: !locked[l.kind] })}
                  >
                    {locked[l.kind] ? <Lock size={14} /> : <Unlock size={14} />}
                  </button>
                }
              >
                {(id) => (
                  <div className="input-group">
                    <Select id={id} placeholder="Select" value={draft[l.field]} options={groups[l.list].filter((n) => l.kind !== 'subcategory' || n.parentId === draft.categoryId).map((n) => ({ value: n.id, label: n.name }))} disabled={l.kind === 'subcategory' && !draft.categoryId} onCreate={() => setAdding(l.kind)} onChange={(e) => (l.field === 'categoryId' ? setDraft((d) => ({ ...d, categoryId: e.target.value, subcategoryId: '' })) : set(l.field, e.target.value))} />
                    <Button variant="brand-outline" icon={<Plus size={18} />} aria-label={`Add a new ${l.label.toLowerCase()}`} onClick={() => setAdding(l.kind)} />
                  </div>
                )}
              </Field>
            ))}
          </div>

          <div className="grid grid--3">
            <Field label="Purchase Price" required>
              {(id) => (
                <NumberInput
                  id={id}
                  min={0}
                  step="0.01"
                  value={draft.purchasePrice}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    set('purchasePrice', v);
                    if (margin) applyMargin(margin, v);
                  }}
                />
              )}
            </Field>
            <Field label="Sales Price" required>
              {(id) => (
                <div className="input-group">
                  <input type="number" className="input input--narrow" aria-label="Profit percent" placeholder="%" min={0} value={margin} onChange={(e) => applyMargin(e.target.value)} />
                  <span className="input-addon input-addon--green" aria-hidden="true">
                    %
                  </span>
                  <NumberInput id={id} min={0} step="0.01" value={draft.salesPrice} onChange={(e) => set('salesPrice', Number(e.target.value))} />
                </div>
              )}
            </Field>
            <Field label="Whole Sales Price" required>
              {(id) => <NumberInput id={id} min={0} step="0.01" value={draft.wholesalePrice} onChange={(e) => set('wholesalePrice', Number(e.target.value))} />}
            </Field>
          </div>

          <div>
            <Button small variant="outline" aria-expanded={moreOpen} icon={moreOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />} onClick={() => setMoreOpen(!moreOpen)}>
              More options (Low / Up Stock, Vat, Discount, Image)
            </Button>
            {moreOpen && (
              <div className="placeholder" role="note">
                Low / Up Stock, Vat and Discount: these fields are named in the design but not shown in any picture, so they are not built.
              </div>
            )}
            {moreOpen && <PictureField url={draft.imageUrl} file={picture} onFile={setPicture} onRemove={() => set('imageUrl', '')} />}
          </div>

          <div className="flags">
            {FLAGS.map(([flag, label]) => (
              <Check key={flag} label={label} checked={draft[flag]} onChange={(e) => set(flag, e.target.checked)} />
            ))}
          </div>

          {error && (
            <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
              {error}
            </p>
          )}

          <div className="row" style={{ borderTop: '1px solid var(--color-border-soft)', paddingTop: 'var(--space-7)' }}>
            <Button variant="success" type="submit" disabled={busy} icon={<Printer size={16} />}>
              {editing ? 'Update Item' : 'Submit Item'}
            </Button>
            <Button variant="success" disabled={busy} icon={<Printer size={16} />} onClick={() => void saveAndPrint()}>
              Save & Print Barcode
            </Button>
            <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/inventory/item/view-items')}>
              View Item
            </Button>
          </div>
        </form>
      </Card>

      {adding && <QuickAddModal kind={adding} parentId={adding === 'subcategory' ? draft.categoryId : undefined} onClose={() => setAdding(null)} onAdded={(created) => set(LISTS.find((l) => l.kind === adding)!.field, created.id)} />}
    </>
  );
}
