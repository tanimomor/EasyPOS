import { ChevronDown, ChevronRight, Save } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, ButtonLink } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Check, Field, NumberInput, Select, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toast, toastError } from '@/shared/ui/toast';
import { useClientsStore, type ClientDraft } from '../clients-store';
import { CLIENT_TYPES, CUSTOMER_CATEGORIES, DISTRICTS, MARKETERS, THANAS } from '../mock-data';

const blank = (): ClientDraft => ({
  name: '',
  type: '',
  category: '',
  mobile: '',
  address: '',
  opening: 0,
  creditLimit: 0,
  district: '',
  thana: '',
  marketer: '',
  roadId: '',
  note: '',
  active: true,
  bank: '',
  contactPerson: '',
  birthDate: '',
});
const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const num = (v: string) => (v === '' ? 0 : Number(v));

export function AddClientPage() {
  const { addClient, nextClientId, roads } = useClientsStore();
  const [d, setD] = useState<ClientDraft>(blank);
  const [more, setMore] = useState(false);
  const navigate = useNavigate();
  const set = <K extends keyof ClientDraft>(k: K, v: ClientDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  const submit = () => {
    const r = addClient(d);
    if (!r.ok) return toastError(r.error);
    toast(`${r.value.name} added as ${r.value.id}.`);
    setD(blank());
    setMore(false);
  };

  return (
    <>
      <PageHeader title="Client Entry" description="Add Client in Software" brandTitle guide />
      <Card>
        <form
          className="client-form stack"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="Client ID" required>{(id) => <TextInput id={id} readOnly value={nextClientId()} />}</Field>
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
              {(id) => <Select id={id} placeholder="Select" disabled={d.type === 'Supplier'} value={d.category} options={opts(CUSTOMER_CATEGORIES)} onChange={(e) => set('category', e.target.value)} />}
            </Field>
            <Field label="Mobile" required>{(id) => <TextInput id={id} inputMode="tel" value={d.mobile} onChange={(e) => set('mobile', e.target.value)} />}</Field>
            <Field label="Address">{(id) => <TextInput id={id} value={d.address} onChange={(e) => set('address', e.target.value)} />}</Field>
            <Field label="Opening Balance">{(id) => <NumberInput id={id} min={0} value={d.opening} onChange={(e) => set('opening', num(e.target.value))} />}</Field>
            <Field label="Credit Limit">{(id) => <NumberInput id={id} min={0} value={d.creditLimit} onChange={(e) => set('creditLimit', num(e.target.value))} />}</Field>
            <Field label="District">
              {(id) => <Select id={id} placeholder="Select" value={d.district} options={opts(DISTRICTS)} onChange={(e) => setD((x) => ({ ...x, district: e.target.value, thana: '' }))} />}
            </Field>
            <Field label="P.S/Thana">
              {(id) => <Select id={id} placeholder="Select P.S/Thana" value={d.thana} options={opts(THANAS[d.district] ?? [])} onChange={(e) => set('thana', e.target.value)} />}
            </Field>
            <Field label="Marketer Name">{(id) => <Select id={id} placeholder="Select" value={d.marketer} options={opts(MARKETERS)} onChange={(e) => set('marketer', e.target.value)} />}</Field>
            <Field label="Client Road">
              {(id) => <Select id={id} placeholder="Select" value={d.roadId} options={roads.map((r) => ({ value: r.id, label: r.name }))} onChange={(e) => set('roadId', e.target.value)} />}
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
            <Button variant="primary" type="submit" icon={<Save size={16} />}>
              Submit Client
            </Button>
            <ButtonLink variant="outline" to="/client/list">
              View Client
            </ButtonLink>
          </div>
        </form>
      </Card>
    </>
  );
}
