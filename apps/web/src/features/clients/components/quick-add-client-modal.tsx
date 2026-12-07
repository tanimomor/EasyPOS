import { useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { toast } from '@/shared/ui/toast';
import { clientsApi } from '../clients-api';
import { blankClient, type Client } from '../types';

/** The "+ Add New" box next to a customer or supplier search: only what is needed to carry on. */
export function QuickAddClientModal({ kind, onClose, onAdded }: { kind: 'customer' | 'supplier'; onClose: () => void; onAdded: (c: Client) => void }) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const client = await clientsApi.create({ ...blankClient(), name, mobile, address, type: kind === 'customer' ? 'Customer' : 'Supplier', category: kind === 'customer' ? 'Retail' : '' });
      toast(`${client.name} added.`);
      onAdded(client);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={kind === 'customer' ? 'Add New Customer' : 'Add New Supplier'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={busy} onClick={() => void save()}>
            Add
          </Button>
        </>
      }
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label="Name" required>{(id) => <TextInput id={id} autoFocus value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Mobile" required>{(id) => <TextInput id={id} inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} />}</Field>
        <Field label="Address">{(id) => <TextInput id={id} value={address} onChange={(e) => setAddress(e.target.value)} />}</Field>
        {error && (
          <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
