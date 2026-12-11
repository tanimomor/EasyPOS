/** Does this request's Origin match one of the configured patterns? A pattern may use `*` as a wildcard, e.g. `https://*.mocommerce.biz`. */
export function matchesOrigin(origin: string, patterns: string[]): boolean {
  return patterns.some((pattern) => {
    if (!pattern.includes('*')) return origin === pattern;
    const regex = new RegExp(`^${pattern.split('*').map(escapeRegExp).join('.*')}$`);
    return regex.test(origin);
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
}
