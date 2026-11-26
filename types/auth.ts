import { User } from '@supabase/supabase-js';
import { Database, UserRole } from './database';

export type Profile = Database['public']['Tables']['profiles']['Row'];

export interface CurrentUserSession {
  user: User;
  profile: Profile | null;
  role: UserRole;
  isAdmin: boolean;
  isCustomer: boolean;
}

export interface AuthActionResult {
  success: boolean;
  error?: string;
  redirectTo?: string;
  message?: string;
}
