import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app';
import { http } from '@/shared/api/http';
import { endSession, getAccessToken, setTokens } from '@/shared/api/session';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { useAuth } from '../auth-store';

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
  endSession();
  useAuth.setState({ status: 'checking', user: null, tenant: null });
});
afterEach(() => vi.unstubAllGlobals());

const signInAs = async (user: ReturnType<typeof userEvent.setup>, password = 'a-long-test-password') => {
  await user.type(await screen.findByLabelText(/shop code/i), 'rahim-store');
  await user.type(screen.getByLabelText(/^email/i), 'rahim@example.com');
  await user.type(screen.getByLabelText(/^password/i), password);
  await user.click(screen.getByRole('button', { name: /^sign in$/i }));
};

describe('the gate', () => {
  it('sends a signed-out person to the sign-in page, then back to where they were going', async () => {
    const user = userEvent.setup();
    show(<App />, '/inventory/item/view-items');
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    await signInAs(user);
    expect(await screen.findByRole('heading', { name: /product list/i })).toBeInTheDocument();
    expect(await screen.findByText('T Shirt Polo')).toBeInTheDocument();
  });

  it('a reload with a saved session signs in again without asking', async () => {
    setTokens('stale', api.tokens.refresh);
    show(<App />, '/inventory/item/view-items');
    expect(await screen.findByRole('heading', { name: /product list/i })).toBeInTheDocument();
    expect(api.calls.some((c) => c.path === '/auth/refresh')).toBe(true);
  });

  it('a saved session the server refuses goes to the sign-in page', async () => {
    setTokens('stale', 'not-the-right-refresh-token-at-all');
    show(<App />, '/dashboard');
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('signing out ends the session and the screens need a sign-in again', async () => {
    const user = userEvent.setup();
    setTokens('stale', api.tokens.refresh);
    show(<App />, '/inventory/item/view-items');
    await screen.findByRole('heading', { name: /product list/i });
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
    expect(api.calls.some((c) => c.path === '/auth/logout')).toBe(true);
  });
});

describe('sign in', () => {
  it('shows the server\'s answer for a wrong password', async () => {
    const user = userEvent.setup();
    show(<App />, '/sign-in');
    await signInAs(user, 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong shop code, email or password');
  });

  it('says which box is empty before asking the server', async () => {
    const user = userEvent.setup();
    show(<App />, '/sign-in');
    await user.click(await screen.findByRole('button', { name: /^sign in$/i }));
    expect(await screen.findAllByText(/./, { selector: '.field__hint' })).not.toHaveLength(0);
    expect(api.calls.some((c) => c.path === '/auth/login')).toBe(false);
  });
});

describe('open a shop', () => {
  const fill = async (user: ReturnType<typeof userEvent.setup>, password: string, code = 'new-shop') => {
    await user.type(await screen.findByLabelText(/shop name/i), 'New Shop');
    await user.type(screen.getByLabelText(/shop code/i), code);
    await user.type(screen.getByLabelText(/your name/i), 'Owner');
    await user.type(screen.getByLabelText(/^email/i), 'owner@example.com');
    await user.type(screen.getByLabelText(/^password/i), password);
    await user.click(screen.getByRole('button', { name: /open shop/i }));
  };

  it('accepts a password of four characters and signs the owner in', async () => {
    const user = userEvent.setup();
    show(<App />, '/register');
    await fill(user, 'abcd');
    await waitFor(() => expect(useAuth.getState().status).toBe('signed-in'));
    expect(api.calls.find((c) => c.path === '/auth/register')?.body).toMatchObject({ password: 'abcd', shopCode: 'new-shop' });
  });

  it('refuses a password of three characters', async () => {
    const user = userEvent.setup();
    show(<App />, '/register');
    await fill(user, 'abc');
    expect(await screen.findByText(/at least 4 characters/i, { selector: '.field__hint' })).toBeInTheDocument();
    expect(api.calls.some((c) => c.path === '/auth/register')).toBe(false);
  });

  it('shows the server\'s message for a shop code that is taken', async () => {
    const user = userEvent.setup();
    show(<App />, '/register');
    await fill(user, 'abcd', 'taken-shop');
    expect(await screen.findByRole('alert')).toHaveTextContent(/already in use/i);
  });
});

describe('the http client', () => {
  it('renews the access token once and tries the request again when the server says 401', async () => {
    setTokens('expired', api.tokens.refresh);
    api.failNext('/products/stats', 401, 'invalid_token', 'Invalid or expired token');
    const stats = await http.get<{ products: number }>('/products/stats');
    expect(stats.products).toBeGreaterThan(0);
    expect(api.calls.filter((c) => c.path === '/auth/refresh')).toHaveLength(1);
    expect(api.calls.filter((c) => c.path === '/products/stats')).toHaveLength(2);
    expect(getAccessToken()).not.toBe('expired');
  });

  it('two requests that both need renewing share one refresh', async () => {
    setTokens('expired', api.tokens.refresh);
    api.failNext('/products/stats', 401);
    api.failNext('/item-groups', 401);
    await Promise.all([http.get('/products/stats'), http.get('/item-groups')]);
    expect(api.calls.filter((c) => c.path === '/auth/refresh')).toHaveLength(1);
  });

  it('turns an error answer into an ApiError with the code and the fields', async () => {
    await expect(http.post('/products', { code: 'x', name: ' ' })).rejects.toMatchObject({ status: 400, code: 'validation_error', details: [{ path: 'name' }] });
  });

  it('says so when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')));
    await expect(http.get('/products')).rejects.toMatchObject({ status: 0, code: 'network' });
  });
});
