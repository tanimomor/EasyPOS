/** Roles a person can hold inside one shop. */
export const ROLES = ['owner', 'manager', 'cashier'] as const;
export type Role = (typeof ROLES)[number];

/** What can be allowed. The server checks these; the screens only hide things. */
export const PERMISSIONS = [
  'sale.create',
  'sale.read',
  'product.read',
  'product.write',
  'stock.read',
  'stock.write',
  'customer.read',
  'customer.write',
  'purchase.write',
  'expense.write',
  'employee.read',
  'employee.write',
  'bank.read',
  'bank.write',
  'target.read',
  'target.write',
  'vehicle.read',
  'vehicle.write',
  'report.read',
  'note.read',
  'note.write',
  'task.read',
  'task.write',
  'reminder.read',
  'reminder.write',
  'ticket.read',
  'ticket.write',
  'user.manage',
  'settings.read',
  'settings.write',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  owner: PERMISSIONS,
  manager: PERMISSIONS.filter((p) => p !== 'user.manage' && p !== 'settings.write'),
  cashier: ['sale.create', 'sale.read', 'product.read', 'stock.read', 'customer.read', 'customer.write'],
};

export const can = (role: Role, permission: Permission) => ROLE_PERMISSIONS[role].includes(permission);
