import { DraftOrderItemRequest } from './DraftOrderItemRequest';
import { EvidenceSpanRequest } from './EvidenceSpanRequest';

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
  items: DraftOrderItemRequest[];
  evidence_spans?: EvidenceSpanRequest[];
}
