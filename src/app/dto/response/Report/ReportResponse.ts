export interface ReportSummaryResponse {
  total_draft_orders: number;
  confirmed_orders: number;
  pending_orders: number;
  rejected_orders: number;
  total_sale_posts: number;
  total_comments_processed: number;
  total_customers: number;
  field_error_breakdown: Record<string, number>;
}
