import { useNavigate } from 'react-router-dom';

import { formatDate, isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { ReportPicker, type ReportDef } from '@/shared/ui/report-picker';
import { addDays } from '../dates';
import { cylinderSetups, cylinderTests, type CylinderSetup, type CylinderTest } from '../others-data';

const n = (v: unknown) => Number(v) || 0;

export function CylinderSetupPage() {
  const navigate = useNavigate();
  const saved = cylinderSetups.useRows((s) => s.rows)[0];
  return (
    <RecordForm<CylinderSetup>
      key={saved?.id ?? 'new'}
      title="Cylinder Test Setup"
      description="Certificate letterhead + default test criteria for this station"
      brandTitle={false}
      guide={false}
      collection={cylinderSetups}
      refKey="station"
      noun="Setup of"
      listPath="/others/vehicle-management/cylinder-test"
      listLabel="Go to Test Entry"
      print={false}
      newButton={false}
      submitLabel="Save"
      blank={() => saved ?? { station: '', regNo: '', address: '', phone1: '', phone2: '', phone3: '', email: '', prefix: 'SRC-', padding: 8, pressure: 4500, seconds: 30, peLimit: 10, retestMonths: 24, testedBy: '', approvedBy: '', testerPrint: '', approverPrint: '' }}
      onSaved={() => navigate('/others/vehicle-management/cylinder-test')}
      sections={[
        { title: 'Station Letterhead', cols: 2, fields: [{ key: 'station', label: 'Station Name', required: true }, { key: 'regNo', label: 'Reg. No.', placeholder: 'e.g. B. Pa: -2(593)/18-20976' }] },
        { cols: 1, fields: [{ key: 'address', label: 'Address' }] },
        { cols: 4, fields: [{ key: 'phone1', label: 'Phone 1', kind: 'phone' }, { key: 'phone2', label: 'Phone 2', kind: 'phone' }, { key: 'phone3', label: 'Phone 3', kind: 'phone' }, { key: 'email', label: 'E-mail' }] },
        { title: 'Certificate Numbering', cols: 2, fields: [{ key: 'prefix', label: 'Certificate Prefix' }, { key: 'padding', label: 'Number Padding (digits)', kind: 'number' }] },
        { title: 'Default Test Criteria', cols: 4, fields: [{ key: 'pressure', label: 'Test Pressure - PSI', kind: 'number' }, { key: 'seconds', label: 'Test Time - Sec.', kind: 'number' }, { key: 'peLimit', label: '% P.E. Limit', kind: 'number' }, { key: 'retestMonths', label: 'Re-test Interval (months)', kind: 'number' }] },
        { title: 'Signatures (default names + small print)', cols: 2, fields: [{ key: 'testedBy', label: 'Tested By (default name)' }, { key: 'approvedBy', label: 'Approved By (default name)' }, { key: 'testerPrint', label: 'Tester small print (under signature)', kind: 'textarea' }, { key: 'approverPrint', label: 'Approver small print (under signature)', kind: 'textarea' }] },
      ]}
    />
  );
}

export function CylinderTestPage() {
  const setup = cylinderSetups.useRows((s) => s.rows)[0];
  const count = cylinderTests.useRows((s) => s.rows.length);
  const pad = (k: number) => `${setup?.prefix ?? 'SRC-'}${String(k).padStart(n(setup?.padding) || 8, '0')}`;
  const derive = (d: Draft): Draft => {
    const elastic = d.totalExp !== '' && d.permExp !== '' ? Math.max(0, n(d.totalExp) - n(d.permExp)) : '';
    const percent = d.totalExp !== '' && d.permExp !== '' && n(d.totalExp) > 0 ? Math.round((n(d.permExp) / n(d.totalExp)) * 1000) / 10 : '';
    return { ...d, elastic, percent, result: percent === '' ? 'PASS' : percent <= n(d.peLimit) ? 'PASS' : 'FAIL', next: addDays(String(d.date), Math.round(30.4 * (n(setup?.retestMonths) || 24))) };
  };
  return (
    <RecordForm<CylinderTest>
      title="Cylinder Test Entry"
      description="Hydrostatic re-test of a CNG cylinder — one entry = one certificate"
      brandTitle={false}
      guide={false}
      collection={cylinderTests}
      refKey="cert"
      noun="Certificate"
      listPath="/others/vehicle-management/cylinder-test-list"
      listLabel="List"
      print
      submitLabel="Save"
      derive={derive}
      validate={(d) => (n(d.actual) > 0 ? null : 'Actual Test Pressure is required.')}
      blank={() =>
        derive({ cert: pad(count + 1), refNo: '', date: isoDate(), serial: '', owner: '', ownerPhone: '', cylinderNo: '', size: '', vehicleNo: '', pressure: n(setup?.pressure) || 4500, seconds: n(setup?.seconds) || 30, peLimit: n(setup?.peLimit) || 10, actual: n(setup?.pressure) || 4500, totalExp: '', permExp: '', elastic: '', percent: '', result: 'PASS', next: '', steam: true, remark: 'RESULT IS GOOD', testedBy: setup?.testedBy ?? '', approvedBy: setup?.approvedBy ?? '', scan: '' }) as Omit<CylinderTest, 'id'>
      }
      sections={[
        { title: 'Certificate', cols: 4, fields: [{ key: 'cert', label: 'Certificate / Tested Cylinder No.' }, { key: 'refNo', label: 'Ref No.' }, { key: 'date', label: 'Date of Test', kind: 'date' }, { key: 'serial', label: 'Serial No.', placeholder: 'e.g. 4 WHEEL (1858)' }] },
        { title: 'Cylinder & Owner', cols: 4, fields: [{ key: 'owner', label: 'Cylinder Owner' }, { key: 'ownerPhone', label: 'Owner Phone', kind: 'phone' }, { key: 'cylinderNo', label: 'Cylinder No.', placeholder: 'e.g. NZS-5454 (FABER 098)' }, { key: 'size', label: 'Cylinder Size', placeholder: 'e.g. 60L' }, { key: 'vehicleNo', label: 'Vehicle No.', placeholder: 'e.g. DHAKA METRO-GA-15-3343' }] },
        { title: 'Test Criteria', cols: 4, fields: [{ key: 'pressure', label: 'Test Pressure — PSI', kind: 'number' }, { key: 'seconds', label: 'Test Time — Sec.', kind: 'number' }, { key: 'peLimit', label: '% P.E. Limit', kind: 'number' }] },
        {
          title: 'Cylinder Test Result',
          cols: 4,
          fields: [
            { key: 'actual', label: 'Actual Test Pressure — PSI', kind: 'number' },
            { key: 'totalExp', label: 'Total Expansion — gm', kind: 'number' },
            { key: 'permExp', label: 'Permanent Expansion — gm', kind: 'number' },
            { key: 'elastic', label: 'Elastic Expansion — gm (auto)', kind: 'readonly' },
            { key: 'percent', label: 'Percent Expansion — % (auto)', kind: 'readonly' },
            { key: 'result', label: 'Test Result', kind: 'readonly' },
            { key: 'next', label: 'Next Tested Date Of', kind: 'readonly' },
            { key: 'steam', label: 'Steam Wash Done', kind: 'check' },
            { key: 'remark', label: 'Result Remark' },
          ],
        },
        { title: 'Signatures & Attachment', cols: 3, fields: [{ key: 'testedBy', label: 'Tested By' }, { key: 'approvedBy', label: 'Approved By' }, { key: 'scan', label: 'Scanned copy / photo (optional)', kind: 'file', noPrint: true }] },
      ]}
    />
  );
}

export function CylinderTestListPage() {
  const navigate = useNavigate();
  return (
    <RecordList<CylinderTest>
      title="Cylinder Test List"
      description="Every certificate issued"
      collection={cylinderTests}
      addLabel="Add Cylinder Test"
      addPath="/others/vehicle-management/cylinder-test"
      remove
      dateOf={(t) => t.date}
      initial={{ text: '', from: addDays(isoDate(), -29), to: isoDate() }}
      textOf={(t) => `${t.cylinderNo} ${t.vehicleNo} ${t.cert} ${t.owner}`}
      placeholder="Cylinder / vehicle / cert / owner"
      above={<Button small onClick={() => navigate('/others/vehicle-management/cylinder-setup')}>Cylinder Test Setup</Button>}
      columns={[
        { header: 'Cert No', cell: (t) => <span className="code">{t.cert}</span> },
        { header: 'Date', cell: (t) => formatDate(t.date) },
        { header: 'Cylinder No', cell: (t) => t.cylinderNo, text: (t) => t.cylinderNo },
        { header: 'Size', cell: (t) => mutedCell(t.size) },
        { header: 'Vehicle', cell: (t) => mutedCell(t.vehicleNo) },
        { header: 'Owner', cell: (t) => mutedCell(t.owner) },
        { header: 'Result', cell: (t) => statusPill(t.result, t.result === 'PASS' ? 'green' : 'red') },
        { header: 'Next Test', cell: (t) => formatDate(t.next) },
      ]}
    />
  );
}

const CYL_COLS = ['Cert No', 'Date', 'Cylinder No', 'Size', 'Vehicle', 'Owner', 'Result', 'Next Test'];
const cyl = (t: CylinderTest) => [t.cert, t.date, t.cylinderNo, t.size, t.vehicleNo, t.owner, t.result, t.next];
const CYL_REPORTS: ReportDef[] = [
  { id: 'register', label: 'Test Register (date range)', run: (r) => ({ columns: CYL_COLS, rows: cylinderTests.all().filter((t) => (!r.from || t.date >= r.from) && (!r.to || t.date <= r.to)).map(cyl) }) },
  { id: 'due', label: 'Due for Re-Test', run: (r) => ({ columns: CYL_COLS, rows: cylinderTests.all().filter((t) => t.next <= (r.to || addDays(isoDate(), 30))).map(cyl) }) },
];
export const CylinderReportsPage = () => <ReportPicker title="Cylinder Test Reports" description="Test register and cylinders due for re-test." reports={CYL_REPORTS} backPath="/others/vehicle-management" />;
