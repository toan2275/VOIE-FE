import { EntityLabel } from '../../../helper/enums/EntityLabel';
import { FieldStatus } from '../../../helper/enums/FieldStatus';
import { OrderStatus } from '../../../helper/enums/OrderStatus';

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

export interface EvidenceSpanRequest {
  label: EntityLabel;
  start_offset: number;
  end_offset: number;
  span_text: string;
  confidence?: number;
}

export interface CreateDraftOrderRequest {
  raw_message: string;
  customer_name?: string | null;
  phone?: string | null;
  shipping_address?: string | null;
  delivery_time?: string | null;
  price_note?: string | null;
  order_note?: string | null;
  extraction_engine?: string | null;
  source_conversation_id?: string | null;
  order_type?: string | null;
  exchange_from_order_id?: string | null;
  items: DraftOrderItemRequest[];
  evidence_spans?: EvidenceSpanRequest[];
}

export interface ReviewOrderRequest {
  status: OrderStatus;
  note?: string | null;
}
