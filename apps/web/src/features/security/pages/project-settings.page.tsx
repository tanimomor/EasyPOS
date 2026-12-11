import { Clock3, Settings as SettingsIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Field, Switch, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { messageOf } from '@/shared/api/http';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { useProjectSettings, type ProjectSettings } from '../security-data';

const TABS = ['General', 'Tracking', 'Pricing & Paper', 'Invoice Display', 'Banner & Note', 'Auto Coupon', 'Language'] as const;

interface Toggle {
  key: keyof ProjectSettings;
  label: string;
  hint: string;
}

const BEHAVIOUR_TOGGLES: Toggle[] = [
  { key: 'dealerMode', label: 'Dealer Mode', hint: 'Enable dealer mode across the system.' },
  { key: 'lossSales', label: 'Loss Sales', hint: 'Show a loss sales report and options.' },
  { key: 'changeActiveStatus', label: 'Change Active Status', hint: 'Allow active status to be changed.' },
  { key: 'requireMobileNumber', label: 'Require Mobile Number', hint: 'Make customer mobile number mandatory.' },
  { key: 'smsAfterSave', label: 'SMS After Save', hint: 'Show an SMS send option after save.' },
  { key: 'autoFocusItemField', label: 'Auto Focus Item Field', hint: 'Auto-focus the item field on entry pages.' },
  { key: 'billingPrice', label: 'Billing Price', hint: 'Show the Billing Price field on Purchase Entry.' },
  { key: 'mobileScanner', label: 'Mobile Scanner', hint: 'Show a mobile scanner option on entry.' },
  { key: 'shareInvoicesAcrossUsers', label: 'Share Invoices Across Users', hint: 'Let users see invoices created by other users.' },
  { key: 'manualStockManage', label: 'Manual Stock Manage', hint: 'Available Qty auto-fills from stock when off.' },
  { key: 'priceCalculation', label: 'Price Calculation', hint: 'Enable the Amount field on Purchase & Sales Entry.' },
  { key: 'govTax', label: 'Gov Tax (Tax Comission / Tax Amount)', hint: 'Show Tax Comission / Tax Amount fields on Sales & POS entries.' },
  { key: 'salesReturnInSales', label: 'Sales Return in Sales', hint: 'Allow a Sales Return directly inside Sales Entry.' },
  { key: 'itemImageOnSalesEntry', label: 'Item Image on Sales Entry', hint: "Show the selected item's photo next to Item Note on Sales Entry." },
  { key: 'itemQuantityAutoSumOff', label: 'Item Quantity Auto Sum Off', hint: 'Re-scanning an item sets its quantity instead of adding to it.' },
  { key: 'expenseGroupShowInExpense', label: 'Expense Group Show in Expense', hint: 'Expense Entry: show a Group drop-down before Search Items.' },
];

/** Project Settings: the General tab's toggles and working hours. The other tabs are not in the design yet. */
export function ProjectSettingsPage() {
  const { settings: saved, save } = useProjectSettings();
  const [form, setForm] = useState<ProjectSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const draft = form ?? saved;
  const dirty = form !== null && saved !== null && JSON.stringify(saved) !== JSON.stringify(form);
  const set = <K extends keyof ProjectSettings>(k: K, v: ProjectSettings[K]) => setForm({ ...(draft as ProjectSettings), [k]: v });
  const enabledCount = draft ? BEHAVIOUR_TOGGLES.filter((t) => draft[t.key]).length : 0;

  const doSave = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      await save(draft);
      setForm(null);
      toast('Project settings saved.');
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Project Settings" description="Configure branch behaviour, invoice presentation and system preferences." guide />
      <div className="dtabs" role="tablist" aria-label="Project settings sections">
        {TABS.map((tab) => (
          <button key={tab} type="button" role="tab" aria-selected={tab === 'General'} onClick={() => tab !== 'General' && notInDesign(tab)}>
            {tab}
          </button>
        ))}
      </div>
      {!draft ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <section className="card">
            <header className="card__head">
              <strong>
                <SettingsIcon size={16} aria-hidden="true" /> System Behaviour
              </strong>
              <span className="muted">Toggle features that apply to the whole branch.</span>
              <span className="pill pill--blue">{enabledCount} enabled</span>
            </header>
            <div className="card__body grid grid--3">
              {BEHAVIOUR_TOGGLES.map((t) => (
                <div key={t.key} className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-5)', alignItems: 'start' }}>
                  <div>
                    <strong>{t.label}</strong>
                    <p className="muted">{t.hint}</p>
                  </div>
                  <Switch checked={draft[t.key] as boolean} onChange={(on) => set(t.key, on as ProjectSettings[typeof t.key])} label={t.label} />
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <header className="card__head">
              <strong>
                <Clock3 size={16} aria-hidden="true" /> Working Hours
              </strong>
              <span className="muted">Work done outside these hours is listed in the "Outside Working Hours Activity" report. Nothing is blocked.</span>
            </header>
            <div className="card__body stack">
              <div className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-5)', alignItems: 'start' }}>
                <div>
                  <strong>Track Work Outside Working Hours</strong>
                  <p className="muted">Every save, edit or delete done before the Opening Time or after the Closing Time — admin included — appears in the report.</p>
                </div>
                <Switch checked={draft.trackWorkOutsideWorkingHours} onChange={(on) => set('trackWorkOutsideWorkingHours', on)} label="Track Work Outside Working Hours" />
              </div>
              <div className="grid grid--2">
                <Field label="Opening Time">{(id) => <TextInput id={id} value={draft.openingTime} onChange={(e) => set('openingTime', e.target.value)} />}</Field>
                <Field label="Closing Time">{(id) => <TextInput id={id} value={draft.closingTime} onChange={(e) => set('closingTime', e.target.value)} />}</Field>
              </div>
            </div>
          </section>

          <div className="card card__body row" style={{ justifyContent: 'space-between' }}>
            <span className="muted" role="status">
              {dirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
            <span className="row">
              <Button onClick={() => setForm(null)}>Reset</Button>
              <Button variant="violet" disabled={busy} onClick={() => void doSave()}>
                Save Changes
              </Button>
            </span>
          </div>
        </>
      )}
    </>
  );
}
