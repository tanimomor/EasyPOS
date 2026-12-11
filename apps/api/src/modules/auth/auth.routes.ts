import { changePasswordSchema, loginSchema, refreshSchema, registerShopSchema, setLoginIdSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { tenant } from '../../middleware/tenant';
import { validateBody } from '../../middleware/validate';
import type { AuthController } from './auth.controller';

export interface AuthRoutesDeps {
  controller: AuthController;
  authenticate: RequestHandler;
  limiter: RequestHandler;
}

export function authRoutes({ controller, authenticate, limiter }: AuthRoutesDeps): Router {
  const router = Router();
  router.post('/register', limiter, validateBody(registerShopSchema), controller.register);
  router.post('/login', limiter, validateBody(loginSchema), controller.login);
  router.post('/refresh', validateBody(refreshSchema), controller.refresh);
  router.post('/logout', validateBody(refreshSchema), controller.logout);
  router.get('/me', authenticate, tenant, controller.me);
  router.patch('/me/password', authenticate, tenant, validateBody(changePasswordSchema), controller.changePassword);
  router.put('/me/login-id', authenticate, tenant, validateBody(setLoginIdSchema), controller.setLoginId);
  router.delete('/me/login-id', authenticate, tenant, controller.removeLoginId);
  return router;
}
