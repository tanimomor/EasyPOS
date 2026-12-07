import { registerShopSchema } from '@easypos/shared';
import { Store } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { AuthFrame, fieldErrors } from './auth-form';
import { useAuth } from './auth-store';

/** Opens a new shop and its owner's account, and signs the owner in. */
export function RegisterPage() {
  const status = useAuth((s) => s.status);
  const registerShop = useAuth((s) => s.registerShop);
  const navigate = useNavigate();
  const [form, setForm] = useState({ shopName: '', shopCode: '', ownerName: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'signed-in') return <Navigate to="/" replace />;

  const set = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
    setMessage('');
  };

  const submit = async () => {
    const parsed = registerShopSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setBusy(true);
    const result = await registerShop(parsed.data);
    setBusy(false);
    if (result.ok) navigate('/', { replace: true });
    else setMessage(result.error);
  };

  return (
    <AuthFrame
      title="Open your shop"
      intro="Make the account for your shop. You can start adding items right after."
      footer={
        <>
          Already have a shop? <Link to="/sign-in">Sign in</Link>
        </>
      }
    >
      <form
        className="stack"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label="Shop name" required hint={errors.shopName}>
          {(id) => <TextInput id={id} autoFocus aria-invalid={!!errors.shopName} value={form.shopName} onChange={(e) => set('shopName', e.target.value)} />}
        </Field>
        <Field label="Shop code" required hint={errors.shopCode ?? 'Used to sign in. Small letters, numbers and dashes.'}>
          {(id) => <TextInput id={id} autoCapitalize="none" aria-invalid={!!errors.shopCode} value={form.shopCode} onChange={(e) => set('shopCode', e.target.value)} />}
        </Field>
        <Field label="Your name" required hint={errors.ownerName}>
          {(id) => <TextInput id={id} autoComplete="name" aria-invalid={!!errors.ownerName} value={form.ownerName} onChange={(e) => set('ownerName', e.target.value)} />}
        </Field>
        <Field label="Email" required hint={errors.email}>
          {(id) => <TextInput id={id} type="email" autoComplete="username" aria-invalid={!!errors.email} value={form.email} onChange={(e) => set('email', e.target.value)} />}
        </Field>
        <Field label="Password" required hint={errors.password ?? 'At least 4 characters.'}>
          {(id) => <TextInput id={id} type="password" autoComplete="new-password" aria-invalid={!!errors.password} value={form.password} onChange={(e) => set('password', e.target.value)} />}
        </Field>
        {message && (
          <p role="alert" className="auth__error">
            {message}
          </p>
        )}
        <Button variant="primary" type="submit" block disabled={busy} icon={<Store size={16} />}>
          {busy ? 'Opening...' : 'Open shop'}
        </Button>
      </form>
    </AuthFrame>
  );
}
