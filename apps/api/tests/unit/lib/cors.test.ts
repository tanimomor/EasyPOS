import { describe, expect, it } from 'vitest';
import { matchesOrigin } from '../../../src/config/cors';

describe('matchesOrigin', () => {
  it('matches a plain origin exactly', () => {
    expect(matchesOrigin('http://localhost:5173', ['http://localhost:5173'])).toBe(true);
    expect(matchesOrigin('http://localhost:5174', ['http://localhost:5173'])).toBe(false);
  });

  it('matches a subdomain wildcard', () => {
    const patterns = ['https://*.mocommerce.biz'];
    expect(matchesOrigin('https://shop.mocommerce.biz', patterns)).toBe(true);
    expect(matchesOrigin('https://a.b.mocommerce.biz', patterns)).toBe(true);
    expect(matchesOrigin('https://mocommerce.biz', patterns)).toBe(false);
    expect(matchesOrigin('https://mocommerce.biz.evil.com', patterns)).toBe(false);
  });

  it('checks every configured pattern', () => {
    const patterns = ['http://localhost:5173', 'https://*.mocommerce.biz'];
    expect(matchesOrigin('https://app.mocommerce.biz', patterns)).toBe(true);
    expect(matchesOrigin('https://other.biz', patterns)).toBe(false);
  });
});
