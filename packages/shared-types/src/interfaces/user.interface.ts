import {UserRole} from '../enums/user-role.enum.js';

export type AuthProvider = 'LOCAL' | 'GOOGLE';

export interface StaffUser {
  id: string;
  email: string;
  name?: string | null;
  role: UserRole;
  provider: AuthProvider;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateStaffPayload {
  email: string;
  password?: string;
  name?: string;
  role: UserRole;
}

export interface UpdateStaffPayload {
  name?: string;
  role?: UserRole;
  password?: string;
  isActive?: boolean;
}
