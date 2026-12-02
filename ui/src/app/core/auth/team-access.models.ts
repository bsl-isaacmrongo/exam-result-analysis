export type ManagedRole = 'admin' | 'user';

export interface ManagedUser {
  id: number;
  name: string | null;
  email: string;
  role: string;
  is_active: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  last_login_at: string | null;
}

export interface UserAccessUpdate {
  role?: ManagedRole;
  is_active?: boolean;
}
