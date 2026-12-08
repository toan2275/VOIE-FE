import { ExtractionMethod } from '../../../helper/enums/ExtractionMethod';
import { FieldStatus } from '../../../helper/enums/FieldStatus';

export interface LlmPreprocessResponse {
  original_text: string;
  normalized_text: string;
  changed: boolean;
  provider_used: string;
  note?: string;
  fallback_reason?: string;
}

export interface SuggestQuestionResponse {
  field: string;
  status: string;
  question: string;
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
  text: string;
  original_text: string;
  llm_preprocess: LlmPreprocessResponse | null;
  intent: string;
  spans: SpanItemResponse[];
  fields: Record<string, FieldResultResponse>;
}

export interface LineOrderItemResponse {
  line_no: number;
  turn_id: string;
  ITEM: string | null;
  ATTR_COLOR: string | null;
  ATTR_SIZE: string | null;
  QTY: number | null;
  ITEM_STATUS: FieldStatus;
}

export interface OverrideHistoryResponse {
  field: string;
  old_value: unknown;
  new_value: unknown;
  turn_id: string;
  turn_text: string;
}

export interface ExtractResponse {
  input_text: string;
  original_text: string;
  llm_preprocess: LlmPreprocessResponse | null;
  method: ExtractionMethod;
  order_status: string;
  spans: SpanItemResponse[];
  fields: Record<string, FieldResultResponse>;
  warnings: ExtractionWarningResponse[];
}

export interface MultiTurnExtractResponse {
  method: ExtractionMethod;
  order_status: string;
  turns: TurnExtractionResponse[];
  fields: Record<string, FieldResultResponse>;
  line_items: LineOrderItemResponse[];
  override_history: OverrideHistoryResponse[];
  conflict_warnings: ExtractionWarningResponse[];
  warnings: ExtractionWarningResponse[];
}

export interface CompareModelOutputResponse {
  method: ExtractionMethod;
  order_status: string;
  turns: TurnExtractionResponse[];
  fields: Record<string, FieldResultResponse>;
  line_items: LineOrderItemResponse[];
  override_history: OverrideHistoryResponse[];
  conflict_warnings: ExtractionWarningResponse[];
  warnings: ExtractionWarningResponse[];
  latency_ms: number;
}

export interface CompareResponse {
  turns_evaluated: Array<{ id: string; text: string }>;
  models: Record<string, CompareModelOutputResponse>;
}
