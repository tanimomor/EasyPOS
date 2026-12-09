import { List, Plus, Printer, Save } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { esc, POPUP_BLOCKED, printDocument } from '../lib/print';
import { nextRef, type Collection, type HasId } from '../lib/local-collection';
import { Button } from './button';
import { Card } from './card';
import { Check, Field, NumberInput, Select, Switch, TextInput } from './field';
import { PageHeader } from './page-header';
import { toast, toastError } from './toast';

export type Value = string | number | boolean;
export type Draft = Record<string, Value>;
export type FieldKind = 'text' | 'number' | 'date' | 'datetime' | 'select' | 'textarea' | 'phone' | 'file' | 'readonly' | 'check' | 'switch' | 'time';

export interface FieldSpec {
  key: string;
  label: string;
  kind?: FieldKind;
  required?: boolean;
  /** For a drop-down: plain names, or value and label pairs. */
  options?: Array<string | { value: string; label: string }>;
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
  /** Called when the drop-down asks for "+ Create new". */
  onCreate?: () => void;
  /** Leave this field out of the printed copy. */
  noPrint?: boolean;
}

export interface Section {
  title?: string;
  cols?: 1 | 2 | 3 | 4;
  fields: FieldSpec[];
}

const optionList = (o: FieldSpec['options']) => (o ?? []).map((x) => (typeof x === 'string' ? { value: x, label: x } : x));

/** One control of a form: it draws the right box for the field's kind. */
export function FieldInput({ spec, value, onChange }: { spec: FieldSpec; value: Value | undefined; onChange: (v: Value) => void }) {
  const kind = spec.kind ?? 'text';
  const readOnly = kind === 'readonly' || spec.disabled;
  if (kind === 'check') return <Check label={spec.label} checked={value === true} disabled={spec.disabled} onChange={(e) => onChange(e.target.checked)} />;
  if (kind === 'switch')
    return (
      <div className="field">
        <div className="field__label">
          <span>{spec.label}</span>
        </div>
        <Switch label={spec.label} checked={value === true} onChange={onChange} />
        {spec.hint && <p className="field__hint">{spec.hint}</p>}
      </div>
    );
  return (
    <Field label={spec.label} required={spec.required} hint={spec.hint}>
      {(id) => {
        if (kind === 'select')
          return <Select id={id} placeholder="Select" disabled={spec.disabled} value={String(value ?? '')} options={optionList(spec.options)} onCreate={spec.onCreate} onChange={(e) => onChange(e.target.value)} />;
        if (kind === 'textarea') return <textarea id={id} className="input" rows={3} placeholder={spec.placeholder} value={String(value ?? '')} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} />;
        if (kind === 'number')
          return <NumberInput id={id} min={0} placeholder={spec.placeholder} readOnly={readOnly} value={value === '' || value === undefined ? '' : Number(value)} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />;
        if (kind === 'file')
          return (
            <input
              id={id}
              type="file"
              className="input"
              onChange={(e) => onChange(e.target.files?.[0]?.name ?? '')}
            />
          );
        const type = kind === 'date' ? 'date' : kind === 'datetime' ? 'datetime-local' : kind === 'time' ? 'time' : 'text';
        return (
          <TextInput
            id={id}
            type={type}
            inputMode={kind === 'phone' ? 'tel' : undefined}
            placeholder={spec.placeholder}
            readOnly={readOnly}
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
          />
        );
      }}
    </Field>
  );
}

/** The sections of a form, each a grid of fields. */
export function Sections({ sections, draft, set }: { sections: Section[]; draft: Draft; set: (key: string, v: Value) => void }) {
  return (
    <>
      {sections.map((s, i) => (
        <div key={s.title ?? i} className="stack">
          {s.title && <h3 className="record__section">{s.title}</h3>}
          <div className={`grid grid--${s.cols ?? 3}`}>
            {s.fields.map((f) => (
              <FieldInput key={f.key} spec={f} value={draft[f.key]} onChange={(v) => set(f.key, v)} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

/** A printed copy of what was typed: every labelled field, one per line. */
export function printDraft(title: string, sections: Section[], draft: Draft) {
  const lines = sections
    .flatMap((s) => s.fields)
    .filter((f) => !f.noPrint && draft[f.key] !== '' && draft[f.key] !== undefined)
    .map((f) => `<p><b>${esc(f.label)}:</b> ${esc(draft[f.key] === true ? 'Yes' : draft[f.key] === false ? 'No' : String(draft[f.key]))}</p>`)
    .join('');
  if (!printDocument(title, `<h3>${esc(title)}</h3>${lines}`)) toastError(POPUP_BLOCKED);
}

interface RecordFormProps<T extends HasId> {
  title: string;
  description?: ReactNode;
  /** Orange title, as on most entry screens. */
  brandTitle?: boolean;
  guide?: boolean;
  breadcrumb?: Array<{ label: string; to?: string }>;
  collection: Collection<T>;
  /** A new record, given its running reference (empty when `refPrefix` is not set). */
  blank: (ref: string) => Omit<T, 'id'>;
  refPrefix?: string;
  sections: Section[] | ((draft: Draft) => Section[]);
  /** Fields worked out from the others, run after every change (a total from its parts). */
  derive?: (draft: Draft) => Draft;
  validate?: (draft: Draft) => string | null;
  listPath: string;
  /** What the list button says, and what a saved record is called in the message. */
  listLabel?: string;
  noun?: string;
  submitLabel?: string;
  print?: boolean;
  /** Content above the sections (a customer picker). */
  lead?: (draft: Draft, set: (key: string, v: Value) => void) => ReactNode;
  /** Content between the fields and the buttons. */
  children?: (draft: Draft, set: (key: string, v: Value) => void) => ReactNode;
  /** Extra buttons after View. */
  extraButtons?: ReactNode;
  /** Runs after a record is saved. */
  onSaved?: (row: T) => void;
  /** A header above the card, like the stat cards of the check screens. */
  top?: ReactNode;
  /** The record's own words for its reference field, so the success message names it. */
  refKey?: string;
  /** A list beside the form, like the salary settings already made. */
  aside?: ReactNode;
  /** Add the "New" button (clears the form). Default true. */
  newButton?: boolean;
}

/** A one-card entry screen: fields in sections, then Submit, Print, New and View. `?edit=<id>` opens a saved record for change. */
export function RecordForm<T extends HasId>(props: RecordFormProps<T>) {
  const { title, description, brandTitle = true, guide = true, breadcrumb, collection, blank, refPrefix, derive, validate, listPath, listLabel = 'View', noun = 'Record', submitLabel = 'Submit', print = true, refKey = 'ref', newButton = true } = props;
  const rows = collection.useRows((s) => s.rows);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const editId = params.get('edit') ?? '';
  const editing = useMemo(() => (editId ? rows.find((r) => r.id === editId) : undefined), [editId, rows]);
  const fresh = () => ({ ...(blank(refPrefix ? nextRef(refPrefix, collection.all().length) : '') as Draft) });
  const [draft, setDraft] = useState<Draft>(() => (editing ? { ...(editing as unknown as Draft) } : fresh()));
  const [loaded, setLoaded] = useState(editId);
  if (editing && loaded !== editId) {
    setLoaded(editId);
    setDraft({ ...(editing as unknown as Draft) });
  }
  const sections = typeof props.sections === 'function' ? props.sections(draft) : props.sections;
  const set = (k: string, v: Value) => setDraft((d) => (derive ? derive({ ...d, [k]: v }) : { ...d, [k]: v }));

  const reset = () => {
    setDraft(fresh());
    if (editId) setParams({}, { replace: true });
    setLoaded('');
  };

  const submit = () => {
    const missing = sections.flatMap((s) => s.fields).find((f) => f.required && (draft[f.key] === '' || draft[f.key] === undefined));
    if (missing) return toastError(`${missing.label} is required.`);
    const problem = validate?.(draft);
    if (problem) return toastError(problem);
    const label = String(draft[refKey] ?? '');
    if (editing) {
      collection.useRows.getState().update(editing.id, draft as Partial<T>);
      toast(`${noun} ${label} updated.`);
      props.onSaved?.({ ...editing, ...draft } as T);
    } else {
      const row = collection.useRows.getState().add(draft as Omit<T, 'id'>);
      toast(`${noun} ${label} saved.`.replace('  ', ' '));
      props.onSaved?.(row);
    }
    reset();
  };

  return (
    <>
      <PageHeader title={title} description={description} brandTitle={brandTitle} guide={guide} breadcrumb={breadcrumb} />
      {props.top}
      <div className={props.aside ? 'record__aside-grid' : undefined}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Card>
          <div className="stack">
            {props.lead?.(draft, set)}
            <Sections sections={sections} draft={draft} set={set} />
            {props.children?.(draft, set)}
          </div>
        </Card>
        <div className="row">
          <Button variant="primary" type="submit" icon={<Save size={16} />}>
            {editing ? 'Update' : submitLabel}
          </Button>
          {print && (
            <Button variant="dark" icon={<Printer size={16} />} onClick={() => printDraft(title, sections, draft)}>
              Print
            </Button>
          )}
          {newButton && (
            <Button variant="success" icon={<Plus size={16} />} onClick={reset}>
              New
            </Button>
          )}
          <Button variant="dark" icon={<List size={16} />} onClick={() => navigate(listPath)}>
            {listLabel}
          </Button>
          {props.extraButtons}
        </div>
      </form>
      {props.aside}
      </div>
    </>
  );
}
