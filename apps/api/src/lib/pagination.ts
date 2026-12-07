import type { Page } from '@easypos/shared';

export const offsetOf = (page: number, limit: number) => (page - 1) * limit;

export function toPage<T>(items: T[], total: number, page: number, limit: number): Page<T> {
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}
