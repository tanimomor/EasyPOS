import { CreditCard, Eye, Hash, ListChecks, Lock, Percent, Plus, Save, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Field, NumberInput, Switch, TextInput } from '@/shared/ui/field';
import { GuideButtons } from '@/shared/ui/page-header';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { ClientPicker } from '../components/client-picker';
import { clientsApi } from '../clients-api';
import type { Client } from '../types';

export function MembershipCardPage() {
  const [editNo, setEditNo] = useState(false);
  const [cardNo, setCardNo] = useState('');
  const [date, setDate] = useState(isoDate());
  const [client, setClient] = useState<Client | null>(null);
  const [discount, setDiscount] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [expiry, setExpiry] = useState(false);
  const [expires, setExpires] = useState('');
  const [autoNo, setAutoNo] = useState('');
  const [busy, setBusy] = useState(false);
  const shownNo = editNo ? cardNo : autoNo;

  const loadNo = useCallback(() => {
    clientsApi.nextCardNo().then(setAutoNo).catch((err) => toastError(messageOf(err)));
  }, []);
  useEffect(loadNo, [loadNo]);

  const reset = () => {
    setEditNo(false);
    setCardNo('');
    setDate(isoDate());
    setClient(null);
    setDiscount(0);
    setRemarks('');
    setExpiry(false);
    setExpires('');
  };

  const submit = async () => {
    if (busy) return;
    if (!client) return toastError('Choose the customer this card is issued to.');
    setBusy(true);
    try {
      const card = await clientsApi.createCard({ cardNo: shownNo, date, clientId: client.id, discount, remarks, expires: expiry ? expires : '' });
      toast(`Card ${card.cardNo} issued.`);
      reset();
      loadNo();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const dash = (t?: string) => t || '—';

  return (
    <>
      <section className="card mc__head">
        <span className="mc__tile" aria-hidden="true">
          <CreditCard size={22} />
        </span>
        <div className="mc__title">
          <div className="row">
            <h1 className="page-head__title">New Membership Card</h1>
            <GuideButtons />
          </div>
          <p className="page-head__sub">Issue a discount membership card linked to a customer.</p>
        </div>
        <Button variant="success" small icon={<Plus size={15} />} onClick={reset}>
          New Entry
        </Button>
      </section>

      <div className="mc">
        <div className="stack">
          <section className="card">
            <header className="card__head mc__sec">
              <span className="mc__tile mc__tile--small" aria-hidden="true"><Hash size={16} /></span>
              <div>
                <h2>Card Information</h2>
                <p className="muted">Card number and issue date.</p>
              </div>
            </header>
            <div className="card__body stack">
              <div className="mc__switch">
                <div>
                  <b>Edit Card Number</b>
                  <p className="muted">Turn this on only if you need to override the auto-generated number.</p>
                </div>
                <Switch label="Edit Card Number" checked={editNo} onChange={setEditNo} />
              </div>
              <div className="grid grid--2">
                <Field label="Card Number" required aside={!editNo && <span className="mc__auto"><Lock size={11} aria-hidden="true" /> Auto</span>}>
                  {(id) => <TextInput id={id} className="mono" readOnly={!editNo} value={shownNo} onChange={(e) => setCardNo(e.target.value)} />}
                </Field>
                <Field label="Date" required>{(id) => <TextInput id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
              </div>
            </div>
          </section>

          <section className="card">
            <header className="card__head mc__sec">
              <span className="mc__tile mc__tile--small" aria-hidden="true"><User size={16} /></span>
              <div>
                <h2>Customer</h2>
                <p className="muted">Search the customer this card is issued to.</p>
              </div>
            </header>
            <div className="card__body stack">
              <ClientPicker kind="customer" label="Search Customer" value={client} onChange={setClient} emptyText="Type customer name..." />
              <div className="grid grid--2">
                <Field label="Customer ID">{(id) => <TextInput id={id} readOnly value={client?.code ?? ''} />}</Field>
                <Field label="Customer Name">{(id) => <TextInput id={id} readOnly value={client?.name ?? ''} />}</Field>
                <Field label="Address">{(id) => <TextInput id={id} readOnly value={client?.address ?? ''} />}</Field>
                <Field label="Mobile">{(id) => <TextInput id={id} readOnly value={client?.mobile ?? ''} />}</Field>
              </div>
            </div>
          </section>

          <section className="card">
            <header className="card__head mc__sec">
              <span className="mc__tile mc__tile--small" aria-hidden="true"><Percent size={16} /></span>
              <div>
                <h2>Benefits</h2>
                <p className="muted">Discount granted to this member.</p>
              </div>
            </header>
            <div className="card__body stack">
              <div className="grid grid--2">
                <Field label="Discount" required hint="Allowed range: 1 – 100.">
                  {(id) => (
                    <div className="input-icon">
                      <NumberInput id={id} min={0} max={100} value={discount || ''} placeholder="0" onChange={(e) => setDiscount(Number(e.target.value))} />
                      <Percent size={16} aria-hidden="true" />
                    </div>
                  )}
                </Field>
                <Field label="Remarks">{(id) => <TextInput id={id} placeholder="Optional notes about this membership..." value={remarks} onChange={(e) => setRemarks(e.target.value)} />}</Field>
              </div>
              <div className="mc__switch">
                <div>
                  <b>Set Expiry Date</b>
                  <p className="muted">Turn this on to stop the discount after a certain date. Off means the card never expires.</p>
                </div>
                <Switch label="Set Expiry Date" checked={expiry} onChange={setExpiry} />
              </div>
              {expiry && <Field label="Expiry Date">{(id) => <TextInput id={id} type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />}</Field>}
            </div>
          </section>
        </div>

        <section className="card mc__preview-card" aria-label="Live Preview">
          <header className="card__head mc__sec">
            <span className="mc__tile mc__tile--small mc__tile--green" aria-hidden="true"><Eye size={16} /></span>
            <div>
              <h2>Live Preview</h2>
              <p className="muted">Updates as you fill the form.</p>
            </div>
          </header>
          <div className="card__body stack">
            <div className="member-card">
              <div className="member-card__top">
                <span className="row"><CreditCard size={16} aria-hidden="true" /> MEMBER CARD</span>
                <span className="member-card__vip">VIP</span>
              </div>
              <p className="member-card__pct">{discount || 0}<small>%</small></p>
              <p className="member-card__label">MEMBER DISCOUNT</p>
              <p className="member-card__name">{client?.name ?? 'Customer Name'}</p>
              <div className="member-card__foot">
                <div>
                  <p className="member-card__label">CARD NO</p>
                  <b className="mono">{shownNo}</b>
                </div>
                <div className="member-card__issued">
                  <p className="member-card__label">ISSUED</p>
                  <b className="mono">{date}</b>
                </div>
              </div>
            </div>
            <dl className="mc__details">
              <div><dt>Customer ID</dt><dd>{dash(client?.code)}</dd></div>
              <div><dt>Mobile</dt><dd>{dash(client?.mobile)}</dd></div>
              <div><dt>Address</dt><dd>{dash(client?.address)}</dd></div>
              <div><dt>Remarks</dt><dd>{dash(remarks)}</dd></div>
              <div><dt>Expires</dt><dd>{expiry && expires ? expires : 'Never'}</dd></div>
            </dl>
          </div>
        </section>
      </div>

      <div className="card action-bar mc__bar">
        <span className="muted"><span className="dot" aria-hidden="true" /> Ready</span>
        <div className="row">
          <Button icon={<ListChecks size={16} />} onClick={() => notInDesign('Membership card list')}>View</Button>
          <Button icon={<Plus size={16} />} onClick={reset}>New</Button>
          <Button variant="primary" disabled={busy} icon={<Save size={16} />} onClick={() => void submit()}>Submit</Button>
        </div>
      </div>
    </>
  );
}
