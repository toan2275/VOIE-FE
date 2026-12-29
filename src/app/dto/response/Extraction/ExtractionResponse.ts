import { ExtractionMethod } from '../../../helper/enums/ExtractionMethod';
import { FieldStatus } from '../../../helper/enums/FieldStatus';

export type SpanSourceMode = 'ORIGINAL' | 'NORMALIZED';

export interface OffsetMappingSegment {
  orig_start: number;
  orig_end: number;
  norm_start: number;
  norm_end: number;
  rule: string;
}

export interface LlmPreprocessResponse {
  original_text: string;
  normalized_text: string;
  changed: boolean;
  provider_used: string;
  span_source_mode?: SpanSourceMode;
  offset_map?: OffsetMappingSegment[];
  note?: string;
  fallback_reason?: string;
}

export interface SuggestQuestionResponse {
  field: string;
  status: string;
  mode?: string;
  question: string;
  estimated_total_vnd?: number | null;
  provider_used: string;
  fallback_reason?: string;
}

export interface SpanItemResponse {
  start: number;
  end: number;
  label: string;
  text: string;
  normalized_value: unknown;
  status: FieldStatus;
  confidence?: number;
}

export interface EvidenceSpanResponse {
  start: number;
  end: number;
  text: string;
  turn_id?: string;
}

export interface FieldResultResponse {
  value: string | null;
  normalized_value: unknown;
  status: FieldStatus;
  ambiguous_reason?: string | null;
  evidence_spans: EvidenceSpanResponse[];
}

export interface ExtractionWarningResponse {
  field: string;
  level: string;
  status: FieldStatus;
  message: string;
}

export interface TurnExtractionResponse {
  id: string;
  sender?: string | null;
  text: string;
  original_text: string;
  span_source_mode?: SpanSourceMode;
  llm_preprocess: LlmPreprocessResponse | null;
  intent: string;
  spans: SpanItemResponse[];
  fields: Record<string, FieldResultResponse>;
}

export interface LineOrderItemResponse {
  line_no: number;
  turn_id: string;
  sku?: string | null;
  category_code?: string | null;
  raw_product_text?: string | null;
  ITEM: string | null;
  ATTR_COLOR: string | null;
  color_code?: string | null;
  color_status?: FieldStatus;
  ATTR_SIZE: string | null;
  size_code?: string | null;
  size_status?: FieldStatus;
  QTY: number | null;
  qty_status?: FieldStatus;
  ITEM_STATUS: FieldStatus;
  variant_id?: string | null;
  variant_sku?: string | null;
  unit_price_vnd?: number | null;
  current_stock?: number | null;
  out_of_stock?: boolean | null;
  line_total_vnd?: number | null;
  stock_warning?: string | null;
}

export interface OverrideHistoryResponse {
  field: string;
  old_value: unknown;
  new_value: unknown;
  turn_id: string;
  turn_text: string;
}

export interface ProductAdviceItemResponse {
  sku: string;
  product_name: string;
  category_code: string;
  matched_variant_sku?: string | null;
  color?: string | null;
  size?: string | null;
  price_vnd?: number | null;
  stock_quantity?: number | null;
  in_stock?: boolean;
  availability_note: string;
}

export interface ReferencedOrderContextResponse {
  order_id?: string | null;
  order_code?: string | null;
  status?: string | null;
  items_summary?: string | null;
  customer_name?: string | null;
  phone?: string | null;
  shipping_address?: string | null;
  total_amount_vnd?: number | null;
  suggested_action?: string | null;
  action_label?: string | null;
}

export interface ConversationAiAssistResponse {
  understood_intent: string;
  understood_intent_label: string;
  conversation_summary: string;
  product_advice: ProductAdviceItemResponse[];
  reply_mode: string;
  suggested_reply: string;
  missing_or_ambiguous_fields: string[];
  referenced_order?: ReferencedOrderContextResponse | null;
  can_auto_create_order: boolean;
  role_boundary_note: string;
  provider_used: string;
  fallback_reason?: string;
}

export interface ExtractResponse {
  input_text: string;
  original_text: string;
  span_source_mode?: SpanSourceMode;
  llm_preprocess: LlmPreprocessResponse | null;
  method: ExtractionMethod;
  order_status: string;
  cancel_intent_detected?: boolean;
  cancel_evidence_span?: EvidenceSpanResponse | null;
  return_intent_detected?: boolean;
  return_evidence_span?: EvidenceSpanResponse | null;
  exchange_intent_detected?: boolean;
  exchange_evidence_span?: EvidenceSpanResponse | null;
  spans: SpanItemResponse[];
  fields: Record<string, FieldResultResponse>;
  warnings: ExtractionWarningResponse[];
}

export interface MultiTurnExtractResponse {
  method: ExtractionMethod;
  span_source_mode?: SpanSourceMode;
  order_status: string;
  cancel_intent_detected?: boolean;
  cancel_evidence_span?: EvidenceSpanResponse | null;
  return_intent_detected?: boolean;
  return_evidence_span?: EvidenceSpanResponse | null;
  exchange_intent_detected?: boolean;
  exchange_evidence_span?: EvidenceSpanResponse | null;
  estimated_total_vnd?: number | null;
  out_of_stock?: boolean;
  turns: TurnExtractionResponse[];
  fields: Record<string, FieldResultResponse>;
  line_items: LineOrderItemResponse[];
  override_history: OverrideHistoryResponse[];
  conflict_warnings: ExtractionWarningResponse[];
  warnings: ExtractionWarningResponse[];
}
