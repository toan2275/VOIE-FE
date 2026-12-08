export interface UserAccountResponse {
  id: string;
  username: string;
  status: 'ACTIVE' | 'INACTIVE' | 'LOCKED';
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone_number: string | null;
  address: string | null;
  roles: string[];
}

export interface PermissionItemResponse {
  id: string;
  code: string;
  name: string;
  resource: string;
  action: string;
  description: string | null;
}

export interface RoleItemResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_default: boolean;
  permissions: string[];
}
