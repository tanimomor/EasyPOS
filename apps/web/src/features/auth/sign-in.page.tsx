import { loginSchema } from '@easypos/shared';
import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { AuthFrame, fieldErrors } from './auth-form';
import { useAuth } from './auth-store';

export function SignInPage() {
  const status = useAuth((s) => s.status);
  const signIn = useAuth((s) => s.signIn);
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [form, setForm] = useState({ shopCode: '', email: '', password: '' });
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
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setBusy(true);
    const result = await signIn(parsed.data);
    setBusy(false);
    if (result.ok) navigate(from, { replace: true });
    else setMessage(result.error);
  };

  return (
    <AuthFrame
      title="Sign in"
      intro="Open your shop with its code, your email and password."
      footer={
        <>
          New here? <Link to="/register">Open a shop</Link>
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
        <Field label="Shop code" required hint={errors.shopCode}>
          {(id) => <TextInput id={id} autoFocus autoCapitalize="none" autoComplete="organization" aria-invalid={!!errors.shopCode} value={form.shopCode} onChange={(e) => set('shopCode', e.target.value)} />}
        </Field>
        <Field label="Email" required hint={errors.email}>
          {(id) => <TextInput id={id} type="email" autoComplete="username" aria-invalid={!!errors.email} value={form.email} onChange={(e) => set('email', e.target.value)} />}
        </Field>
        <Field label="Password" required hint={errors.password}>
          {(id) => <TextInput id={id} type="password" autoComplete="current-password" aria-invalid={!!errors.password} value={form.password} onChange={(e) => set('password', e.target.value)} />}
        </Field>
        {message && (
          <p role="alert" className="auth__error">
            {message}
          </p>
        )}
        <Button variant="primary" type="submit" block disabled={busy} icon={<LogIn size={16} />}>
          {busy ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
    </AuthFrame>
  );
}
