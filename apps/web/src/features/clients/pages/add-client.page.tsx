import { ChevronDown, ChevronRight, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { Button, ButtonLink } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Check, Field, NumberInput, Select, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toast, toastError } from '@/shared/ui/toast';
import { useListOptions } from '@/shared/lib/list-options-store';
import { AddNameModal } from '@/shared/ui/add-name-modal';
import { clientsApi } from '../clients-api';
import { CLIENT_TYPES } from '../options';
import { useRoads } from '../roads-store';
import { blankClient, type ClientDraft } from '../types';

/** The drop-downs of this form that take a new name. */
const ADDABLE = { category: 'Customer Category', district: 'District', thana: 'P.S/Thana', marketer: 'Marketer', roadId: 'Road' } as const;
type Addable = keyof typeof ADDABLE;

const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const num = (v: string) => (v === '' ? 0 : Number(v));

export function AddClientPage() {
  const { roads, add: addRoad } = useRoads();
  const { names, add: addName } = useListOptions();
  const [adding, setAdding] = useState<Addable | null>(null);
  const [d, setD] = useState<ClientDraft>(blankClient);
  const [more, setMore] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ClientDraft>(k: K, v: ClientDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  const loadCode = useCallback(() => {
    clientsApi.nextCode().then(setCode).catch((err) => toastError(messageOf(err)));
  }, []);
  useEffect(loadCode, [loadCode]);

  const saveName = async (field: Addable, name: string) => {
    if (field === 'roadId') {
      const result = await addRoad(name);
      return result.ok ? { ok: true as const, value: result.value.id } : result;
    }
    if (field === 'thana') return addName('thana', name, d.district);
    return addName(field === 'category' ? 'customer-category' : field, name);
  };
  const choose = (field: Addable, value: string) => setD((x) => (field === 'district' ? { ...x, district: value, thana: '' } : { ...x, [field]: value }));

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const client = await clientsApi.create(d);
      toast(`${client.name} added as ${client.code}.`);
      setD(blankClient());
      setMore(false);
      loadCode();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Client Entry" description="Add Client in Software" brandTitle guide />
      <Card>
        <form
          className="client-form stack"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Field label="Client ID" required>{(id) => <TextInput id={id} readOnly value={code} />}</Field>
          <Field label="Client Name" required>{(id) => <TextInput id={id} placeholder="Name" value={d.name} onChange={(e) => set('name', e.target.value)} />}</Field>
          <div className="grid grid--2">
            <Field label="Client Type" required>
              {(id) => (
                <Select
                  id={id}
                  placeholder="Select"
                  value={d.type}
                  options={opts(CLIENT_TYPES)}
                  onChange={(e) => {
                    const type = e.target.value as ClientDraft['type'];
                    setD((x) => ({ ...x, type, category: type === 'Supplier' ? '' : x.category }));
                  }}
                />
              )}
            </Field>
            <Field label="Customer Category" note="(Customer / Both only)">
              {(id) => <Select id={id} placeholder="Select" disabled={d.type === 'Supplier'} value={d.category} options={opts(names('customer-category'))} onCreate={() => setAdding('category')} onChange={(e) => set('category', e.target.value)} />}
            </Field>
            <Field label="Mobile" required>{(id) => <TextInput id={id} inputMode="tel" value={d.mobile} onChange={(e) => set('mobile', e.target.value)} />}</Field>
            <Field label="Address">{(id) => <TextInput id={id} value={d.address} onChange={(e) => set('address', e.target.value)} />}</Field>
            <Field label="Opening Balance">{(id) => <NumberInput id={id} min={0} value={d.opening} onChange={(e) => set('opening', num(e.target.value))} />}</Field>
            <Field label="Credit Limit">{(id) => <NumberInput id={id} min={0} value={d.creditLimit} onChange={(e) => set('creditLimit', num(e.target.value))} />}</Field>
            <Field label="District">
              {(id) => <Select id={id} placeholder="Select" value={d.district} options={opts(names('district'))} onCreate={() => setAdding('district')} onChange={(e) => setD((x) => ({ ...x, district: e.target.value, thana: '' }))} />}
            </Field>
            <Field label="P.S/Thana">
              {(id) => <Select id={id} placeholder="Select P.S/Thana" value={d.thana} options={opts(d.district ? names('thana', d.district) : [])} onCreate={d.district ? () => setAdding('thana') : undefined} onChange={(e) => set('thana', e.target.value)} />}
            </Field>
            <Field label="Marketer Name">{(id) => <Select id={id} placeholder="Select" value={d.marketer} options={opts(names('marketer'))} onCreate={() => setAdding('marketer')} onChange={(e) => set('marketer', e.target.value)} />}</Field>
            <Field label="Client Road">
              {(id) => <Select id={id} placeholder="Select" value={d.roadId} options={roads.map((r) => ({ value: r.id, label: r.name }))} onCreate={() => setAdding('roadId')} onChange={(e) => set('roadId', e.target.value)} />}
            </Field>
          </div>
          <Field label="Special Note">{(id) => <TextInput id={id} value={d.note} onChange={(e) => set('note', e.target.value)} />}</Field>
          <div>
            <Button variant="outline" small aria-expanded={more} icon={more ? <ChevronDown size={14} /> : <ChevronRight size={14} />} onClick={() => setMore(!more)}>
              More details (Bank, Contact Person, Birth Date...)
            </Button>
          </div>
          {more && (
            <div className="grid grid--3">
              <Field label="Bank">{(id) => <TextInput id={id} value={d.bank} onChange={(e) => set('bank', e.target.value)} />}</Field>
              <Field label="Contact Person">{(id) => <TextInput id={id} value={d.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />}</Field>
              <Field label="Birth Date">{(id) => <TextInput id={id} type="date" value={d.birthDate} onChange={(e) => set('birthDate', e.target.value)} />}</Field>
            </div>
          )}
          <Check label="Active" checked={d.active} onChange={(e) => set('active', e.target.checked)} />
          <div className="row">
            <Button variant="primary" type="submit" disabled={busy} icon={<Save size={16} />}>
              Submit Client
            </Button>
            <ButtonLink variant="outline" to="/client/list">
              View Client
            </ButtonLink>
          </div>
        </form>
      </Card>
      {adding && <AddNameModal label={ADDABLE[adding]} onSave={(name) => saveName(adding, name)} onAdded={(value) => choose(adding, value)} onClose={() => setAdding(null)} />}
    </>
  );
}
