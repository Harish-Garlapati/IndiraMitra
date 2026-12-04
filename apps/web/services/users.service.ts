import { apiFetch } from '@/lib/api';
import type { RoleItem, UserAccountItem } from './types';

export interface CreateUserInput {
  username: string;
  email?: string;
  fullName: string;
  password: string;
  roleCode: string;
  districtId?: number;
  mandalId?: number;
}

export const usersService = {
  listUsers: () => apiFetch<UserAccountItem[]>('/users'),
  listRoles: () => apiFetch<RoleItem[]>('/roles'),
  createUser: (payload: CreateUserInput) =>
    apiFetch<UserAccountItem>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
