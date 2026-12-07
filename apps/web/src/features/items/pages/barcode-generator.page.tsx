import { Box, Building2, CircleAlert, Printer, RefreshCw, SlidersHorizontal, Tag, FileText, Type, Plus, Save, DollarSign, LayoutGrid, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useListOptions } from '@/shared/lib/list-options-store';
import { AddNameModal } from '@/shared/ui/add-name-modal';
import { Button } from '@/shared/ui/button';
import { Field, NumberInput, Select, TextInput, Check } from '@/shared/ui/field';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { ItemPicker } from '../components/item-picker';
import { LabelPreview } from '../components/label-preview';
import { nameOf, useGroups } from '../groups-store';
import { useLabelDesign } from '../label-design-store';
import { A4_SHEET, cellSize, printRoll, printSheet, type Label, type SheetSettings } from '../label';
import type { Item, LabelDesign } from '../types';

const LINES = [
  ['department', 'Department', Building2],
  ['branch', 'Branch', Box],
  ['name', 'Name', Tag],
  ['price', 'Price', DollarSign],
  ['footer', 'Footer', CircleAlert],
] as const;
const SIZE_FIELDS = [
  ['department', 'Dept'],
  ['branch', 'Branch'],
  ['name', 'Name'],
  ['price', 'Price'],
  ['code', 'Code'],
  ['footer', 'Footer'],
] as const;

const START_DESIGN: LabelDesign = {
  lines: { department: false, branch: true, name: true, price: true, footer: false },
  fontSize: { department: 6, branch: 12, name: 12, price: 10, code: 8, footer: 10 },
  branchName: '',
};

interface Row {
  key: number;
  item: Item;
  color: string;
  size: string;
  footer: string;
  copies: number;
}

let rowKey = 1;

export function BarcodeGeneratorPage() {
  const { departments } = useGroups();
  const saved = useLabelDesign();
  const [item, setItem] = useState<Item | null>(null);
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const { names, add: addName } = useListOptions();
  const [adding, setAdding] = useState<'color' | 'size' | null>(null);
  const [footer, setFooter] = useState('No Change without receipt');
  const [copies, setCopies] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [generated, setGenerated] = useState(false);
  // The saved design arrives from the server; until then the screen shows the starting one.
  const [design, setDesign] = useState<LabelDesign>(START_DESIGN);
  useEffect(() => {
    if (saved.design) setDesign(saved.design);
  }, [saved.design]);
  const [roll, setRoll] = useState({ width: 38, height: 25, qty: 1 });
  const [sheet, setSheet] = useState<SheetSettings>(A4_SHEET);

  const toLabel = (it: Item, c: string, s: string, f: string): Label => ({
    code: it.code,
    name: it.name,
    price: it.salesPrice,
    department: nameOf(departments, it.departmentId),
    variant: [c, s].filter(Boolean).join(' / '),
    footer: f,
  });

  const addRow = (it: Item, n = copies) => {
    setRows((r) => [...r, { key: rowKey++, item: it, color, size, footer, copies: n }]);
    toast(`${it.name} added to the list.`);
  };

  const add = () => {
    if (!item) return toastError('Choose an item first: scan it or search it.');
    if (!(copies > 0)) return toastError('Copies must be at least 1.');
    addRow(item);
  };

  const previewLabel = rows[0] ? toLabel(rows[0].item, rows[0].color, rows[0].size, rows[0].footer) : item ? toLabel(item, color, size, footer) : null;
  const expanded = () => rows.flatMap((r) => Array.from({ length: r.copies }, () => toLabel(r.item, r.color, r.size, r.footer)));
  const cell = cellSize(sheet);
  const perSheet = sheet.columns * sheet.rows;

  const blocked = () => toastError('The browser blocked the print window. Allow pop-ups for this page.');
  const printA4 = () => {
    if (rows.length === 0) return toastError('Add at least one label to the list first.');
    if (!printSheet(expanded(), design, sheet)) blocked();
  };
  const printRollLabels = () => {
    if (rows.length === 0) return toastError('Add at least one label to the list first.');
    const labels = expanded().flatMap((l) => Array.from({ length: roll.qty }, () => l));
    if (!printRoll(labels, design, roll)) blocked();
  };

  const setLine = (key: keyof LabelDesign['lines']) => setDesign((d) => ({ ...d, lines: { ...d.lines, [key]: !d.lines[key] } }));
  const setFont = (key: keyof LabelDesign['fontSize'], v: number) => setDesign((d) => ({ ...d, fontSize: { ...d.fontSize, [key]: v } }));
  const num = (v: string) => (v === '' ? 0 : Number(v));

  return (
    <>
      <div className="gen">
        <section className="card gen__main">
          <header className="gen__head">
            <span className="row">
              <Box size={16} aria-hidden="true" />
              <h1>Barcode Generator</h1>
            </span>
            <span>Scan or search an item</span>
          </header>
          <div className="card__body stack">
            <ItemPicker
              scanNote="— prints one label at once"
              searchNote="— type part of the name or code"
              onSelect={(it, how) => {
                setItem(it);
                if (how === 'scan') addRow(it, 1);
              }}
            />
            <div className="stack" style={{ borderTop: '1px solid var(--color-border-soft)', paddingTop: 'var(--space-7)' }}>
              <p className="gen__section">
                <b>Item details</b> <span className="muted">— filled from the item master, read only</span>
              </p>
              <div className="gen__details">
                <Field label="Item Code">{(id) => <TextInput id={id} readOnly value={item?.code ?? ''} />}</Field>
                <Field label="Item Name">{(id) => <TextInput id={id} readOnly value={item?.name ?? ''} />}</Field>
                <Field label="Price">{(id) => <TextInput id={id} readOnly value={item ? String(item.salesPrice) : ''} />}</Field>
                <Field label="Department">{(id) => <TextInput id={id} readOnly value={item ? nameOf(departments, item.departmentId) : ''} />}</Field>
              </div>
            </div>
            <div className="stack" style={{ borderTop: '1px solid var(--color-border-soft)', paddingTop: 'var(--space-7)' }}>
              <p className="gen__section">
                <b>Label text for this item</b> <span className="muted">— copied into the list when you press Add; editing it later does not change rows already added</span>
              </p>
              <div className="gen__text">
                <Field label="Color / Size" note="(prints on its own line)">
                  {() => (
                    <div className="grid grid--2">
                      <Select aria-label="Color" placeholder="— Color —" value={color} options={names('color').map((c) => ({ value: c, label: c }))} onCreate={() => setAdding('color')} onChange={(e) => setColor(e.target.value)} />
                      <Select aria-label="Size" placeholder="— Size —" value={size} options={names('size').map((s) => ({ value: s, label: s }))} onCreate={() => setAdding('size')} onChange={(e) => setSize(e.target.value)} />
                    </div>
                  )}
                </Field>
                <Field label="Footer text" note="(bottom line)">
                  {(id) => <TextInput id={id} value={footer} onChange={(e) => setFooter(e.target.value)} />}
                </Field>
                <Field label="Copies">
                  {(id) => (
                    <div className="input-group">
                      <NumberInput id={id} min={1} value={copies} onChange={(e) => setCopies(Math.max(0, Math.floor(num(e.target.value))))} />
                      <Button variant="brand-outline" icon={<Plus size={16} />} onClick={add}>
                        Add
                      </Button>
                    </div>
                  )}
                </Field>
              </div>
            </div>
            {rows.length > 0 && (
              <div className="table-wrap" aria-label="Labels to print">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Item Code</th>
                      <th>Item Name</th>
                      <th>Color / Size</th>
                      <th>Footer</th>
                      <th className="num">Copies</th>
                      <th>
                        <span className="sr-only">Remove</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td className="code">{r.item.code}</td>
                        <td>{r.item.name}</td>
                        <td>{[r.color, r.size].filter(Boolean).join(' / ')}</td>
                        <td>{r.footer}</td>
                        <td className="num">{r.copies}</td>
                        <td>
                          <Button small icon={<Trash2 size={15} />} aria-label={`Remove ${r.item.name}`} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <aside className="card gen__side" aria-label="Preview and settings">
          <header className="card__head">
            <span className="row">
              <SlidersHorizontal size={16} aria-hidden="true" />
              <h2 style={{ fontSize: 'var(--text-strong)' }}>Preview & Settings</h2>
            </span>
            <span className="muted" style={{ fontSize: 'var(--text-caption)' }}>
              Default 38mm × 25mm
            </span>
          </header>
          <div className="card__body stack">
            <div>
              <p className="gen__section">
                <b>Preview</b> <span className="muted gen__right">2× actual size · press Generate to refresh</span>
              </p>
              <div className="gen__preview" aria-label="Label preview">
                {generated && previewLabel && <LabelPreview label={previewLabel} design={design} mm={roll} scale={2} />}
              </div>
            </div>

            <fieldset className="gen__box">
              <legend className="gen__legend">
                <Type size={14} aria-hidden="true" /> Label design <span className="muted">— saved for this branch, applies to every print</span>
              </legend>
              <p className="gen__sub">Lines to print</p>
              <div className="row">
                {LINES.map(([key, label, Icon]) => (
                  <button key={key} type="button" className="toggle-chip" aria-pressed={design.lines[key]} onClick={() => setLine(key)}>
                    <Icon size={13} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
              <p className="gen__sub">Font size (px)</p>
              <div className="gen__fonts">
                {SIZE_FIELDS.map(([key, label]) => (
                  <Field key={key} label={label}>
                    {(id) => <NumberInput id={id} min={1} value={design.fontSize[key]} onChange={(e) => setFont(key, num(e.target.value))} />}
                  </Field>
                ))}
              </div>
              <Field label="Branch name on label">
                {(id) => <TextInput id={id} value={design.branchName} onChange={(e) => setDesign({ ...design, branchName: e.target.value })} />}
              </Field>
              <div>
                <Button
                  variant="primary"
                  small
                  icon={<Save size={15} />}
                  onClick={async () => {
                    const r = await saved.save(design);
                    if (r.ok) toast('Label design saved for this branch.');
                    else toastError(r.error);
                  }}
                >
                  Save (Font + Options)
                </Button>
              </div>
            </fieldset>

            <fieldset className="gen__box">
              <legend className="gen__legend">
                <Tag size={14} aria-hidden="true" /> Roll label size
              </legend>
              <div className="grid grid--3">
                <Field label="Width (mm)">{(id) => <NumberInput id={id} min={10} value={roll.width} onChange={(e) => setRoll({ ...roll, width: num(e.target.value) })} />}</Field>
                <Field label="Height (mm)">{(id) => <NumberInput id={id} min={10} value={roll.height} onChange={(e) => setRoll({ ...roll, height: num(e.target.value) })} />}</Field>
                <Field label="Qty">{(id) => <NumberInput id={id} min={1} value={roll.qty} onChange={(e) => setRoll({ ...roll, qty: Math.max(1, Math.floor(num(e.target.value))) })} />}</Field>
              </div>
            </fieldset>

            <fieldset className="gen__box">
              <legend className="gen__legend">
                <FileText size={14} aria-hidden="true" /> Sheet print settings
              </legend>
              <p className="muted" style={{ fontSize: 'var(--text-caption)' }}>
                <b style={{ color: 'var(--color-brand-text)' }}>{perSheet} labels</b> per sheet · {cell.width.toFixed(1)} × {cell.height.toFixed(1)} mm each
              </p>
              <Field label="Paper size">{(id) => <Select id={id} value="a4" options={[{ value: 'a4', label: 'A4 — 210 × 297 mm' }]} onChange={() => undefined} />}</Field>
              <Field label="Labels per sheet">{(id) => <Select id={id} value="44" options={[{ value: '44', label: '44 per sheet (4 × 11) — Default' }]} onChange={() => undefined} />}</Field>
              <p className="gen__sub">Page margin (mm)</p>
              <div className="grid grid--3">
                <Field label="Top">{(id) => <NumberInput id={id} min={0} value={sheet.marginTop} onChange={(e) => setSheet({ ...sheet, marginTop: num(e.target.value) })} />}</Field>
                <Field label="Bottom">{(id) => <NumberInput id={id} min={0} value={sheet.marginBottom} onChange={(e) => setSheet({ ...sheet, marginBottom: num(e.target.value) })} />}</Field>
                <Field label="Left/Right">{(id) => <NumberInput id={id} min={0} value={sheet.marginSide} onChange={(e) => setSheet({ ...sheet, marginSide: num(e.target.value) })} />}</Field>
              </div>
              <div className="gen__gap">
                <Check label="Leave a gap after each item" checked={sheet.gapAfterItem} onChange={(e) => setSheet({ ...sheet, gapAfterItem: e.target.checked })} />
                <Field label="Blank rows">{(id) => <NumberInput id={id} min={0} value={sheet.blankRows} onChange={(e) => setSheet({ ...sheet, blankRows: Math.max(0, Math.floor(num(e.target.value))) })} />}</Field>
              </div>
            </fieldset>
          </div>
        </aside>
      </div>

      <div className="card action-bar gen__bar">
        <div className="row">
          <Button variant="primary" icon={<RefreshCw size={16} />} onClick={() => setGenerated(true)}>
            Generate
          </Button>
          <span className="gen__divider" aria-hidden="true" />
          <span className="muted">Roll printer:</span>
          <Button small icon={<Printer size={15} />} onClick={printRollLabels}>
            Print roll
          </Button>
          <span className="gen__divider" aria-hidden="true" />
          <span className="muted">Paper sheet:</span>
          <Button variant="dark" icon={<Printer size={16} />} onClick={printA4}>
            Print A4 (multi items)
          </Button>
        </div>
        <Button variant="dark" icon={<LayoutGrid size={16} />} onClick={() => notInDesign('Bulk Select & Print')}>
          Bulk Select & Print
        </Button>
      </div>
      {adding && (
        <AddNameModal label={adding === 'color' ? 'Color' : 'Size'} onSave={(name) => addName(adding, name)} onAdded={adding === 'color' ? setColor : setSize} onClose={() => setAdding(null)} />
      )}
    </>
  );
}
