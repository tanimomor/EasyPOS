import { Children, isValidElement, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { BankRoutes } from '@/features/bank/bank-routes';
import { EmployeeRoutes } from '@/features/employee/employee-routes';
import { ClientsRoutes } from '@/features/clients/clients-routes';
import { AccountsRoutes } from '@/features/accounts/accounts-routes';
import { SecurityRoutes } from '@/features/security/security-routes';
import { OthersRoutes } from '../others-routes';

/** Every route of Employee, Bank, Others, Accounts and Security, as [path, page]. */
const routes = (fragment: ReactElement): Array<[string, ReactElement]> => {
  const out: Array<[string, ReactElement]> = [];
  const walk = (node: ReactElement) =>
    Children.forEach((node.props as { children?: ReactElement | ReactElement[] }).children, (child) => {
      if (!isValidElement(child)) return;
      const p = child.props as { path?: string; element?: ReactElement };
      if (p.path && p.element) out.push([p.path, p.element]);
      else walk(child);
    });
  walk(fragment);
  return out;
};
const all = [...routes(EmployeeRoutes()), ...routes(BankRoutes()), ...routes(OthersRoutes()), ...routes(AccountsRoutes()), ...routes(SecurityRoutes()).filter(([p]) => !p.includes('installment')), ...routes(ClientsRoutes()).filter(([p]) => ['payment', 'receive', 'shop-visit'].some((k) => p.includes(k)))];

beforeEach(() => {
  localStorage.clear();
  installFakeApi();
});
afterEach(() => vi.unstubAllGlobals());

describe('every built screen of Employee, Bank, Others, Accounts and Security', () => {
  it('has the screens we expect', () => {
    expect(all.length).toBeGreaterThanOrEqual(95);
    expect(new Set(all.map(([p]) => p)).size).toBe(all.length);
  });
  it.each(all)('%s opens with a title and no crash', (_path, element) => {
    const { container, unmount } = show(element);
    expect(container.querySelector('h1, h2, .hub__title, .card__head')).not.toBeNull();
    unmount();
  });
});
