export interface CustomerTierOption {
  value: 'BRONZE' | 'SILVER' | 'GOLD' | 'DIAMOND';
  label: string;
}

export const CUSTOMER_TIER_OPTIONS: CustomerTierOption[] = [
  { value: 'BRONZE', label: 'Thành viên (Đồng)' },
  { value: 'SILVER', label: 'Khách hàng Bạc' },
  { value: 'GOLD', label: 'Khách hàng Vàng' },
  { value: 'DIAMOND', label: 'Khách Kim cương (VIP)' }
];

export function normalizeCustomerTier(tier?: string | null): 'BRONZE' | 'SILVER' | 'GOLD' | 'DIAMOND' {
  switch ((tier || '').trim().toUpperCase()) {
    case 'DIAMOND':
      return 'DIAMOND';
    case 'GOLD':
    case 'VIP':
      return 'GOLD';
    case 'SILVER':
    case 'RETURNING':
      return 'SILVER';
    default:
      return 'BRONZE';
  }
}

export function getCustomerTierLabel(tier?: string | null): string {
  switch (normalizeCustomerTier(tier)) {
    case 'DIAMOND':
      return 'Kim cương (VIP)';
    case 'GOLD':
      return 'Khách hàng Vàng';
    case 'SILVER':
      return 'Khách hàng Bạc';
    default:
      return 'Thành viên (Đồng)';
  }
}

export function getCustomerTierBadgeClass(tier?: string | null): string {
  switch (normalizeCustomerTier(tier)) {
    case 'DIAMOND':
      return 'badge-info';
    case 'GOLD':
      return 'badge-warning';
    case 'SILVER':
      return 'badge-indigo';
    default:
      return 'badge-draft';
  }
}

export function isVipCustomerTier(tier?: string | null): boolean {
  const normalized = normalizeCustomerTier(tier);
  return normalized === 'DIAMOND' || normalized === 'GOLD';
}
