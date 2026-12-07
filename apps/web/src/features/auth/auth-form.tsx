import type { ReactNode } from 'react';

/** The frame around the sign-in and register forms: the name, a card, and a line to the other form. */
export function AuthFrame({ title, intro, children, footer }: { title: string; intro: string; children: ReactNode; footer: ReactNode }) {
  return (
    <main className="auth">
      <section className="card auth__card">
        <div className="auth__brand">
          <span className="brand__mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M5 7h14M5 12h10M5 17h14" />
            </svg>
          </span>
          <span className="brand__name">
            Easy<b>POS</b>
          </span>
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
