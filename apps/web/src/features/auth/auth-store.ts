import { can, type AuthResponseDto, type LoginDto, type Permission, type RegisterShopDto, type TenantDto, type UserDto } from '@easypos/shared';
import { create } from 'zustand';
import { http, messageOf } from '@/shared/api/http';
import { endSession, getRefreshToken, onSessionEnd, onSessionRefreshed, refreshSession, setTokens } from '@/shared/api/session';
import { fail, ok, type Result } from '@/shared/lib/result';

interface AuthState {
  /** checking: a reload is finding out whether the session is still good. */
  status: 'checking' | 'signed-out' | 'signed-in';
  user: UserDto | null;
  tenant: TenantDto | null;
  restore: () => Promise<void>;
  signIn: (input: LoginDto) => Promise<Result>;
  registerShop: (input: RegisterShopDto) => Promise<Result>;
  signOut: () => Promise<void>;
  can: (permission: Permission) => boolean;
  setUser: (user: UserDto) => void;
}

export const useAuth = create<AuthState>((set, get) => {
  const enter = (r: AuthResponseDto) => set({ status: 'signed-in', user: r.user, tenant: r.tenant });
  // A renewed session may carry a changed name or role.
  onSessionRefreshed(enter);
  // The server said the session is over (it was ended elsewhere, or the refresh token was refused).
  onSessionEnd(() => set({ status: 'signed-out', user: null, tenant: null }));

  return {
    status: 'checking',
    user: null,
    tenant: null,

    restore: async () => {
      const r = await refreshSession();
      if (r) enter(r);
      else set({ status: 'signed-out', user: null, tenant: null });
    },

    signIn: async (input) => {
      try {
        const r = await http.post<AuthResponseDto>('/auth/login', input, { anonymous: true });
        setTokens(r.accessToken, r.refreshToken);
        enter(r);
        return ok(undefined);
      } catch (err) {
        return fail(messageOf(err));
      }
    },

    registerShop: async (input) => {
      try {
        const r = await http.post<AuthResponseDto>('/auth/register', input, { anonymous: true });
        setTokens(r.accessToken, r.refreshToken);
        enter(r);
        return ok(undefined);
      } catch (err) {
        return fail(messageOf(err));
      }
    },

    signOut: async () => {
      const refreshToken = getRefreshToken();
      // Ending it on the server is best effort: the person is signed out here either way.
      if (refreshToken) await http.post('/auth/logout', { refreshToken }, { anonymous: true }).catch(() => undefined);
      endSession();
      set({ status: 'signed-out', user: null, tenant: null });
    },

    can: (permission) => {
      const user = get().user;
      return !!user && can(user.role, permission);
    },

    setUser: (user) => set({ user }),
  };
});
