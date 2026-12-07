import { useState } from 'react';
import { useListOptions } from '@/shared/lib/list-options-store';
import { AddNameModal } from '@/shared/ui/add-name-modal';
import { Field, Select, TextInput } from '@/shared/ui/field';

/** "Select Employee" and the read-only "Employee ID" beside it. */
export function EmployeePick({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const { names, add } = useListOptions();
  const [adding, setAdding] = useState(false);
  const employees = names('employee');
  const at = employees.indexOf(value);
  return (
    <div className="grid emp">
      <Field label="Select Employee">{(id) => <Select id={id} placeholder="Select" value={value} options={employees.map((n) => ({ value: n, label: n }))} onCreate={() => setAdding(true)} onChange={(e) => onChange(e.target.value)} />}</Field>
      <Field label="Employee ID">{(id) => <TextInput id={id} readOnly value={at < 0 ? '' : `E-${String(at + 1).padStart(2, '0')}`} />}</Field>
      {adding && <AddNameModal label="Employee" onSave={(name) => add('employee', name)} onAdded={onChange} onClose={() => setAdding(false)} />}
    </div>
  );
}
