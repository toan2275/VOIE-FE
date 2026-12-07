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
}

export interface BenchmarksResponse {
  experiment_suite: string;
  train_records: number;
  train_duration_ms: number;
  results: Record<string, Record<string, BenchmarkSplitMetrics>>;
}
