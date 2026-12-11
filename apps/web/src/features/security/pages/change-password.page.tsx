import type { UserDto } from '@easypos/shared';
import { Check, Eye, EyeOff, KeyRound, Lock, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/features/auth/auth-store';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { PageHeader } from '@/shared/ui/page-header';
import { toast, toastError } from '@/shared/ui/toast';
import { accountSecurityApi } from '../security-api';

const RULES: Array<{ label: string; test: (p: string) => boolean }> = [
  { label: 'At least 4 characters', test: (p) => p.length >= 4 },
  { label: 'A number', test: (p) => /\d/.test(p) },
  { label: 'A letter', test: (p) => /[a-zA-Z]/.test(p) },
  { label: 'A symbol', test: (p) => /[^a-zA-Z0-9]/.test(p) },
];

const TIPS = [
  { icon: <ShieldCheck size={14} aria-hidden="true" />, tone: 'green', text: 'Use a long passphrase' },
  { icon: <Lock size={14} aria-hidden="true" />, tone: 'blue', text: 'Mix character types' },
  { icon: <ShieldAlert size={14} aria-hidden="true" />, tone: 'yellow', text: "Don't reuse an old password" },
  { icon: <KeyRound size={14} aria-hidden="true" />, tone: 'red', text: 'Keep it private' },
] as const;

function PasswordInput({ id, value, onChange, placeholder }: { id?: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="input-group">
      <input id={id} className="input" type={shown ? 'text' : 'password'} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <Button
        variant="outline"
        icon={shown ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
        aria-label={shown ? 'Hide password' : 'Show password'}
        onClick={() => setShown((s) => !s)}
      />
    </div>
  );
}

/** Account Security: change the signed-in person's password, and set up a custom login ID to use instead of the email. */
export function ChangePasswordPage() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(false);

  const dirty = current !== '' || next !== '' || confirm !== '';
  const clear = () => {
    setCurrent('');
    setNext('');
    setConfirm('');
  };

  const update = async () => {
    if (!current) return toastError('Enter the current password.');
    if (!RULES.every((r) => r.test(next))) return toastError('The new password does not meet all the requirements.');
    if (next !== confirm) return toastError('The new password and its confirmation do not match.');
    setBusy(true);
    try {
      await accountSecurityApi.changePassword({ currentPassword: current, newPassword: next });
      clear();
      toast('Password updated.');
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Account Security"
        description="Keep your sign-in safe: change your password or set up a custom login ID."
        guide
        actions={
          <span className="pill pill--green">
            <ShieldCheck size={12} aria-hidden="true" /> Encrypted Connection
          </span>
        }
      />
      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        <section className="card">
          <header className="card__head">
            <strong>
              <Lock size={16} aria-hidden="true" /> Change Password
            </strong>
          </header>
          <div className="card__body stack">
            <Field label="Current Password">{(id) => <PasswordInput id={id} value={current} onChange={setCurrent} />}</Field>
            <Field label="New Password">
              {(id) => (
                <>
                  <PasswordInput id={id} value={next} onChange={setNext} />
                  <ul className="stack" style={{ marginTop: 6, gap: 2 }}>
                    {RULES.map((r) => {
                      const ok = r.test(next);
                      return (
                        <li key={r.label} className="row" style={{ gap: 6, color: ok ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                          {ok ? <Check size={13} aria-hidden="true" /> : <X size={13} aria-hidden="true" />}
                          <span>{r.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </Field>
            <Field label="Confirm New Password">{(id) => <PasswordInput id={id} value={confirm} onChange={setConfirm} />}</Field>
            <Button variant="soft" small onClick={() => setModal(true)}>
              Setup Custom Login ID
            </Button>
          </div>
        </section>
        <section className="card">
          <header className="card__head">
            <strong>Password Tips</strong>
          </header>
          <div className="card__body stack">
            {TIPS.map((tip) => (
              <div key={tip.text} className="row" style={{ gap: 10 }}>
                <span className={`pill pill--${tip.tone}`} style={{ padding: 6 }}>
                  {tip.icon}
                </span>
                <span>{tip.text}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="card card__body row" style={{ justifyContent: 'space-between' }}>
        <span className="muted" role="status">
          {dirty ? 'Unsaved changes' : 'Ready'}
        </span>
        <span className="row">
          <Button onClick={clear}>Clear</Button>
          <Button variant="violet" disabled={busy} onClick={() => void update()}>
            Update Password
          </Button>
        </span>
      </div>
      {modal && user && <SetupLoginIdModal initial={user.customLoginId} onClose={() => setModal(false)} onSaved={setUser} />}
    </>
  );
}

function SetupLoginIdModal({ initial, onClose, onSaved }: { initial: string | null; onClose: () => void; onSaved: (user: UserDto) => void }) {
  const [loginId, setLoginId] = useState(initial ?? '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!loginId.trim()) return toastError('Enter a Custom Login ID.');
    if (!password) return toastError('Enter your password to confirm.');
    setBusy(true);
    try {
      const user = await accountSecurityApi.setLoginId({ customLoginId: loginId.trim(), password });
      onSaved(user);
      toast('Custom login ID saved.');
      onClose();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const user = await accountSecurityApi.removeLoginId();
      onSaved(user);
      toast('Custom login ID removed.');
      onClose();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Setup Custom Login ID"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {initial && (
            <Button disabled={busy} onClick={() => void remove()}>
              Remove
            </Button>
          )}
          <Button variant="violet" disabled={busy} onClick={() => void save()}>
            Save
          </Button>
        </>
      }
    >
      <div className="stack">
        <Field label="Custom Login ID" hint="This ID can be used instead of your regular User ID to log in.">
          {(id) => <TextInput id={id} value={loginId} onChange={(e) => setLoginId(e.target.value)} />}
        </Field>
        <Field label="Confirm Password">{(id) => <PasswordInput id={id} value={password} onChange={setPassword} />}</Field>
      </div>
    </Modal>
  );
}
