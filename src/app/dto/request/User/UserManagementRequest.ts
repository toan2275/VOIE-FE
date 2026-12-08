export interface UpdateUserProfileRequest {
  first_name?: string;
  last_name?: string;
  email: string;
  phone_number?: string;
  address?: string;
}

export interface AssignRolesRequest {
  role_codes: string[];
}

export interface UpsertRoleRequest {
  code: string;
  name: string;
  description?: string;
  permission_codes?: string[];
}
