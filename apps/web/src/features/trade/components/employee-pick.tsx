import { Field, Select, TextInput } from '@/shared/ui/field';
import { EMPLOYEES } from '../mock-data';

/** "Select Employee" and the read-only "Employee ID" beside it. */
export function EmployeePick({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const emp = EMPLOYEES.find((x) => x.name === value);
  return (
    <div className="grid emp">
      <Field label="Select Employee">{(id) => <Select id={id} placeholder="Select" value={value} options={EMPLOYEES.map((x) => ({ value: x.name, label: x.name }))} onChange={(e) => onChange(e.target.value)} />}</Field>
      <Field label="Employee ID">{(id) => <TextInput id={id} readOnly value={emp?.id ?? ''} />}</Field>
    </div>
  );
}
