export interface CreateHitlFeedbackRequest {
  draft_order_id?: string;
  raw_text: string;
  engine_used?: string;
  predicted_json?: string;
  corrected_json?: string;
  corrected_fields?: string;
}

export interface ExportHitlDatasetRequest {
  ids?: string[];
  include_already_exported?: boolean;
  mark_exported?: boolean;
}
