export interface HitlFeedbackResponse {
  id: string;
  draft_order_id: string | null;
  raw_text: string;
  engine_used: string | null;
  corrected_fields: string | null;
  reviewed_by: string | null;
  exported_to_dataset: boolean;
  created_at: string;
}
