import { Building2, CloudUpload, Image, Info, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { messageOf } from '@/shared/api/http';
import { toast, toastError } from '@/shared/ui/toast';
import { uploadLogo, useBranchInfo, type Branch } from '../security-data';

const MAX_LOGO = 1_000_000;

/** Branch Management: the branch's name, mobile, address and logo, printed on documents. The branch ID is made once and never changes. */
export function BranchInfoPage() {
  const { info: saved, save } = useBranchInfo();
  const [form, setForm] = useState<Branch | null>(null);
  const [busy, setBusy] = useState(false);
  const draft = form ?? saved ?? null;
  const dirty = form !== null && saved !== null && JSON.stringify(saved) !== JSON.stringify(form);
  const set = <K extends keyof Branch>(k: K, v: Branch[K]) => setForm({ ...(draft as Branch), [k]: v });

  const pickLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g)$/.test(file.type)) return toastError('The logo must be a PNG or JPG picture.');
    if (file.size > MAX_LOGO) return toastError('The logo is too big. Use a picture under 1 MB.');
    try {
      set('logoUrl', await uploadLogo(file));
    } catch (err) {
      toastError(messageOf(err));
    }
  };
  const doSave = async () => {
    if (!draft) return;
    if (!draft.name.trim()) return toastError('Branch Name is required.');
    setBusy(true);
    try {
      await save({ name: draft.name.trim(), mobile: draft.mobile, address: draft.address, logoUrl: draft.logoUrl });
      setForm(null);
      toast('Branch information saved.');
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Branch Management"
        description="Update your branch identity, contact details and logo."
        guide
        actions={
          <span className="pill pill--green">
            <ShieldCheck size={12} aria-hidden="true" /> Administrator Access
          </span>
        }
      />
      {!draft ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <div className="grid grid--2" style={{ alignItems: 'start' }}>
            <section className="card">
              <header className="card__head">
                <strong>
                  <Image size={16} aria-hidden="true" /> Branch Logo
                </strong>
                <span className="muted">Used on invoices, reports and the dashboard.</span>
              </header>
              <div className="card__body stack">
                <div style={{ display: 'grid', placeItems: 'center', minHeight: 200, background: 'var(--color-surface-subtle)', borderRadius: 'var(--radius-tile)' }}>
                  {draft.logoUrl ? <img src={draft.logoUrl} alt="Branch logo" style={{ maxWidth: 220, maxHeight: 220 }} /> : <Building2 size={56} aria-hidden="true" />}
                </div>
                <label className="card" style={{ display: 'grid', placeItems: 'center', gap: 4, padding: 20, borderStyle: 'dashed', cursor: 'pointer' }}>
                  <CloudUpload size={22} aria-hidden="true" />
                  <strong>Click to upload or drag &amp; drop</strong>
                  <span className="muted">PNG, JPG · square images look best</span>
                  <input type="file" accept="image/png,image/jpeg" aria-label="Upload New Logo" hidden onChange={(e) => void pickLogo(e.target.files?.[0])} />
                </label>
                <p className="muted">A square logo around 512 × 512 px gives the cleanest result on receipts.</p>
              </div>
            </section>
            <section className="card">
              <header className="card__head">
                <strong>
                  <Info size={16} aria-hidden="true" /> Branch Information
                </strong>
                <span className="muted">These details appear on documents printed from this branch.</span>
              </header>
              <div className="card__body stack">
                <div className="grid grid--2">
                  <Field label="Branch ID" hint="Auto-generated and cannot be changed." note="(Read only)">
                    {(id) => <TextInput id={id} readOnly value={draft.branchId} />}
                  </Field>
                  <Field label="Mobile" hint="Primary contact number for this branch.">
                    {(id) => <TextInput id={id} inputMode="tel" value={draft.mobile} onChange={(e) => set('mobile', e.target.value)} />}
                  </Field>
                </div>
                <Field label="Branch Name" hint="Shown on invoice headers and the application title bar.">
                  {(id) => <TextInput id={id} value={draft.name} onChange={(e) => set('name', e.target.value)} />}
                </Field>
                <Field label="Address" hint="Full postal address — printed on invoices and reports.">
                  {(id) => <textarea id={id} className="input" rows={4} value={draft.address} onChange={(e) => set('address', e.target.value)} />}
                </Field>
              </div>
            </section>
          </div>
          <div className="card card__body row" style={{ justifyContent: 'space-between' }}>
            <span className="muted" role="status">
              {dirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
            <span className="row">
              <Button icon={<RotateCcw size={16} />} onClick={() => setForm(null)}>
                Reset
              </Button>
              <Button variant="violet" icon={<Save size={16} />} disabled={busy} onClick={() => void doSave()}>
                Save Changes
              </Button>
            </span>
          </div>
        </>
      )}
    </>
  );
}
