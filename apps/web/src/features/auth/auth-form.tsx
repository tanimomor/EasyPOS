import type { ReactNode } from 'react';
import { BrandMark } from '@/shared/ui/brand-mark';

/** The frame around the sign-in and register forms: the name, a card, and a line to the other form. */
export function AuthFrame({ title, intro, children, footer }: { title: string; intro: string; children: ReactNode; footer: ReactNode }) {
  return (
    <main className="auth">
      <section className="card auth__card">
        <div className="auth__brand">
          <BrandMark />
          <span className="brand__name">Mozaic ERP</span>
        </div>
        <h1>{title}</h1>
        <p className="muted">{intro}</p>
        {children}
        <p className="auth__foot">{footer}</p>
      </section>
    </main>
  );
}

/** The first message per field from a zod result, so each box can show its own. */
export function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? '');
    if (key && !out[key]) out[key] = i.message;
  }
  return out;
}
