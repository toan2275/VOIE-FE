import { FieldStatus } from '../../../helper/enums/FieldStatus';

export interface DraftOrderItemRequest {
  sku?: string | null;
  raw_product_text: string;
  quantity?: number | null;
  color?: string | null;
  size?: string | null;
  sku_status?: FieldStatus;
}
