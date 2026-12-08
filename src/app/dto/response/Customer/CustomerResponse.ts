export interface CustomerResponse {
  id: string;
  customer_code: string;
  full_name: string | null;
  phone: string;
  email: string | null;
  default_address: string | null;
  tier: string;
  total_orders: number;
  note: string | null;
}
