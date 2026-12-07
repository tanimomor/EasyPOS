import type { Role } from '@easypos/shared';

export interface AuthContext {
  userId: string;
  tenantId: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      /** Who is signed in. Set by the authenticate middleware. */
      auth?: AuthContext;
      /** The shop this request is for. Set by the tenant middleware. */
      tenantId?: string;
    }
  }
}
