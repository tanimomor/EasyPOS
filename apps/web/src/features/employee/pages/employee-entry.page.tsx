import { List, Plus, Printer, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { messageOf } from '@/shared/api/http';
import { isoDate } from '@/shared/lib/format';
import { useListOptions } from '@/shared/lib/list-options-store';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { PageHeader } from '@/shared/ui/page-header';
import { printDraft, Sections, type Draft, type Section, type Value } from '@/shared/ui/record-form';
import { toast, toastError } from '@/shared/ui/toast';
import { employeesApi } from '../employee-api';
import { BLOOD, DESIGNATIONS, EMPLOYEE_TYPES, GENDERS, MARITAL, RELIGIONS, type Employee } from '../employee-data';
import { useEmployeesStore } from '../employees-store';

type Fields = Omit<Employee, 'id' | 'ref' | 'entry' | 'image'>;

const blank = (): Fields => {
  const today = isoDate();
  return {
    name: '', date: today, type: '', district: '', thana: '', fatherName: '', motherName: '', birthDate: today, marital: '', blood: '', gender: '', religion: '',
    presentAddress: '', permanentAddress: '', mobile: '', nid: '', email: '', designation: '', workingHours: '', salary: '', conveyance: '', iftar: '', eidBonus: '',
    increment: '', prevCompany: '', prevCompanyAddress: '', prevDesignation: '', prevSalary: '', joinDate: today, endDate: today, opening: 0, active: true, autoSalary: false,
  };
};

/** Employee Entry: add one, or change one (`?edit=<id>`). The server numbers it and keeps it. */
export function EmployeeEntryPage() {
  const { names } = useListOptions();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const editId = params.get('edit') ?? '';
  const [d, setD] = useState<Fields>(blank);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: Value) => setD((x) => ({ ...x, [k]: v }) as Fields);

  const loadCode = () => {
    employeesApi.nextCode().then(setCode).catch((err) => toastError(messageOf(err)));
  };
  useEffect(() => {
    if (!editId) {
      loadCode();
      return;
    }
    employeesApi
      .get(editId)
      .then(({ id: _id, ref, entry: _entry, image: _image, ...rest }) => {
        void [_id, _entry, _image];
        setCode(ref);
        setD(rest);
      })
      .catch((err) => toastError(messageOf(err)));
  }, [editId]);

  const sections: Section[] = [
    {
      fields: [
        { key: 'ref', label: 'Employee ID', kind: 'readonly', required: true },
        { key: 'name', label: 'Employee Name', required: true },
        { key: 'date', label: 'Date', kind: 'date', required: true },
        { key: 'type', label: 'Emplyee Type', kind: 'select', options: [...EMPLOYEE_TYPES] },
        { key: 'district', label: 'Select District', kind: 'select', options: names('district') },
        { key: 'thana', label: 'Thana', kind: 'select', options: names('thana', d.district || undefined) },
      ],
    },
    {
      fields: [
        { key: 'fatherName', label: "Father's Name" },
        { key: 'motherName', label: "Mother's Name" },
        { key: 'birthDate', label: 'Date of Birth', kind: 'date', required: true },
        { key: 'marital', label: 'Matrial Status', kind: 'select', options: MARITAL },
        { key: 'blood', label: 'Blood Group', kind: 'select', options: BLOOD },
        { key: 'gender', label: 'Gender', kind: 'select', options: GENDERS },
        { key: 'religion', label: 'Religion', kind: 'select', options: RELIGIONS },
        { key: 'presentAddress', label: 'Present Address' },
        { key: 'permanentAddress', label: 'Permanent Address' },
        { key: 'mobile', label: 'Mobile', kind: 'phone' },
        { key: 'nid', label: 'National ID' },
        { key: 'email', label: 'Email' },
      ],
    },
    {
      fields: [
        { key: 'designation', label: 'Present Designation', kind: 'select', options: DESIGNATIONS },
        { key: 'workingHours', label: 'Working Hours', kind: 'number', required: true },
        { key: 'salary', label: 'Present Salary', kind: 'number', required: true },
        { key: 'conveyance', label: 'Conveyance Bill', kind: 'number' },
        { key: 'iftar', label: 'Ramadan Iftari Bill', kind: 'number' },
        { key: 'eidBonus', label: 'Eid Bonus', kind: 'number' },
        { key: 'increment', label: 'Increment Range', placeholder: 'e.g. 5% - 10%' },
        { key: 'prevCompany', label: 'Previous Company' },
        { key: 'prevCompanyAddress', label: 'Previous Company Address' },
        { key: 'prevDesignation', label: 'Previous Designation' },
        { key: 'prevSalary', label: 'Previous Salary', kind: 'number' },
        { key: 'joinDate', label: 'Join Date', kind: 'date' },
        { key: 'endDate', label: 'End Date', kind: 'date' },
        { key: 'opening', label: 'Opening Balance', kind: 'number' },
        { key: 'active', label: 'Active', kind: 'switch' },
        { key: 'autoSalary', label: 'Auto Salary', kind: 'switch' },
      ],
    },
  ];
  const shown: Draft = { ...(d as unknown as Draft), ref: code };

  const reset = () => {
    setD(blank());
    if (editId) setParams({}, { replace: true });
    else loadCode();
  };
  const submit = async () => {
    if (busy) return;
    const missing = sections.flatMap((s) => s.fields).find((f) => f.required && (shown[f.key] === '' || shown[f.key] === undefined));
    if (missing) return toastError(`${missing.label} is required.`);
    setBusy(true);
    try {
      const saved = editId ? await employeesApi.update(editId, d) : await employeesApi.create(d);
      useEmployeesStore.setState({ status: 'idle' });
      toast(`${saved.name} ${editId ? 'updated as' : 'added as'} ${saved.ref}.`);
      reset();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Employee Entry" description="Add and manage employee information and records." brandTitle guide />
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Card>
          <div className="stack">
            <Sections sections={sections} draft={shown} set={set} />
          </div>
        </Card>
        <div className="row">
          <Button variant="primary" type="submit" disabled={busy} icon={<Save size={16} />}>
            {editId ? 'Update' : 'Submit'}
          </Button>
          <Button variant="dark" icon={<Printer size={16} />} onClick={() => printDraft('Employee Entry', sections, shown)}>
            Print
          </Button>
          <Button variant="success" icon={<Plus size={16} />} onClick={reset}>
            New
          </Button>
          <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/employee/list')}>
            View
          </Button>
        </div>
      </form>
    </>
  );
}
