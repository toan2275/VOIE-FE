import { ExtractResponse } from '../Extraction/ExtractionResponse';

export interface QuickSample {
  label: string;
  text: string;
}

export interface QuickSamplesResponse {
  samples: QuickSample[];
}

export interface ConversationMessage {
  id: string;
  sender: 'customer' | 'staff';
  time: string;
  selectable: boolean;
  default_selected: boolean;
  text: string;
}

export interface SampleConversation {
  id: string;
  customer_name: string;
  channel: string;
  phenomena: string[];
  messages: ConversationMessage[];
}

export interface ConversationsDocResponse {
  version: string;
  description: string;
  conversations: SampleConversation[];
}

export interface MetricCounts {
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface SliceMetric {
  count: number;
  span_micro_f1: number;
  normalized_em: number;
  record_em: number;
  false_fill_rate: number;
}

export interface ErrorSampleMismatch {
  field: string;
  gold_status: string;
  gold_norm: unknown;
  pred_status: string;
  pred_norm: unknown;
}

export interface ErrorSampleItem {
  id: string;
  phenomenon: string;
  text: string;
  mismatches: ErrorSampleMismatch[];
}

export interface BenchmarkSplitMetrics {
  record_count: number;
  span_micro: MetricCounts;
  span_macro_f1: number;
  per_label: Record<string, MetricCounts>;
  normalized_exact_match: number;
  field_status_accuracy: number;
  record_exact_match: number;
  false_fill_rate: number;
  missing_detection: MetricCounts;
  ambiguous_ooc_detection: MetricCounts;
  by_slice?: Record<string, SliceMetric>;
  error_samples?: ErrorSampleItem[];
}

export interface BenchmarksResponse {
  experiment_suite: string;
  seed?: number;
  train_records: number;
  train_duration_ms: number;
  results: Record<string, Record<string, BenchmarkSplitMetrics>>;
}

export interface BenchmarkEvaluateRequest {
  phenomenon?: string;
  custom_text?: string;
  use_llm?: boolean;
}

export interface BenchmarkFieldComparisonResponse {
  field: string;
  gold_status: string;
  gold_normalized: unknown;
  pred_status: string;
  pred_normalized: unknown;
  status_matched: boolean;
  value_matched: boolean;
}

export interface BenchmarkLiveSampleResultResponse {
  id: string;
  phenomenon: string;
  text: string;
  order_status: string | null;
  matched_fields: number;
  total_comparable_fields: number;
  record_exact_match: boolean;
  status_match: boolean;
  false_fill: boolean;
  latency_ms: number;
  comparisons: BenchmarkFieldComparisonResponse[];
  extraction?: ExtractResponse | null;
}

export interface BenchmarkLiveEvalResponse {
  engine: string;
  phenomenon_filter: string;
  total_samples: number;
  record_exact_match_count: number;
  record_exact_match_rate: number;
  field_status_accuracy: number;
  normalized_exact_match: number;
  false_fill_rate: number;
  total_latency_ms: number;
  avg_latency_ms: number;
  results: BenchmarkLiveSampleResultResponse[];
}
