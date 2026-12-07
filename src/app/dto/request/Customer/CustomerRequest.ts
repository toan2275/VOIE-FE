export interface UpsertCustomerRequest {
  full_name?: string;
  phone: string;
  email?: string;
  default_address?: string;
  tier?: string;
  note?: string;
}
