import { FieldStatus } from '../../../helper/enums/FieldStatus';

export interface DraftOrderItemRequest {
  sku?: string | null;
  variant_id?: string | null;
  category_code?: string | null;
  raw_product_text: string;
  quantity?: number | null;
  unit_price_vnd?: number | null;
  color?: string | null;
  size?: string | null;
  sku_status?: FieldStatus;
}
