import { EntityLabel } from '../../../helper/enums/EntityLabel';
import { FieldStatus } from '../../../helper/enums/FieldStatus';
import { OrderStatus } from '../../../helper/enums/OrderStatus';

export interface DraftOrderItemResponse {
  id: string;
  sku: string | null;
  variant_id?: string | null;
  category_code: string | null;
  raw_product_text: string;
  quantity: number | null;
  quantity_status: FieldStatus;
  color: string | null;
  size: string | null;
  unit_price_vnd?: number | null;
  sku_status: FieldStatus;
}

export interface OrderEvidenceSpanResponse {
  id: string;
  label: EntityLabel;
  start_offset: number;
  end_offset: number;
  span_text: string;
  confidence: number | null;
}

export interface DraftOrderResponse {
  id: string;
  order_code: string;
  raw_message: string;
  customer_name: string | null;
  phone: string | null;
  shipping_address: string | null;
  delivery_time: string | null;
  price_note: string | null;
  order_note: string | null;
  status: OrderStatus;
  extraction_engine: string | null;
  needs_manual_review: boolean;
  total_amount_vnd?: number | null;
  order_type?: string | null;
  exchange_from_order_id?: string | null;
  exchange_from_order_code?: string | null;
  return_reason?: string | null;
  cancel_reason?: string | null;
  cancelled_by?: string | null;
  cancelled_at?: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  items: DraftOrderItemResponse[];
  evidence_spans: OrderEvidenceSpanResponse[];
}
