export interface HitlFeedbackResponse {
  id: string;
  draft_order_id: string | null;
  draft_order_code: string | null;
  raw_text: string;
  engine_used: string | null;
  predicted_json: string | null;
  corrected_json: string | null;
  corrected_fields: string | null;
  reviewed_by: string | null;
  exported_to_dataset: boolean;
  created_at: string;
}

export interface HitlFeedbackSummaryResponse {
  total_count: number;
  pending_export_count: number;
  exported_count: number;
  field_error_breakdown: Record<string, number>;
  engine_breakdown: Record<string, number>;
}

export interface HitlFeedbackExportResponse {
  exported_count: number;
  filename: string;
  marked_exported: boolean;
  jsonl_content: string;
}
