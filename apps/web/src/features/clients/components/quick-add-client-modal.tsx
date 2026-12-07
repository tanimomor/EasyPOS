import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { toast } from '@/shared/ui/toast';
import { useClientsStore } from '../clients-store';
import type { Client } from '../types';

/** The "+ Add New" box next to a customer or supplier search: only what is needed to carry on. */
export function QuickAddClientModal({ kind, onClose, onAdded }: { kind: 'customer' | 'supplier'; onClose: () => void; onAdded: (c: Client) => void }) {
  const addClient = useClientsStore((s) => s.addClient);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  const save = () => {
    const r = addClient({
      name,
      type: kind === 'customer' ? 'Customer' : 'Supplier',
      category: 'Retail',
      mobile,
      address,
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
    if (!r.ok) return setError(r.error);
    toast(`${r.value.name} added.`);
    onAdded(r.value);
  };

  return (
    <Modal
      title={kind === 'customer' ? 'Add New Customer' : 'Add New Supplier'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save}>
            Add
          </Button>
        </>
      }
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          save();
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
