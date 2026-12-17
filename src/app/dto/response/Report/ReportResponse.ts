export interface DailyMetricPoint {
  date_label: string;
  iso_date: string;
  order_count: number;
  confirmed_count: number;
  revenue_vnd: number;
}

export interface TopProductStat {
  sku: string | null;
  product_name: string;
  image_url: string | null;
  sold_qty: number;
  revenue_vnd: number;
  share_percent: number;
}

export interface RecentCommentSummary {
  id: string;
  post_id: string | null;
  post_code: string | null;
  conversation_id?: string | null;
  author_name: string;
  comment_text: string;
  reply_status: string;
  created_at: string;
}

export interface RecentOrderSummary {
  id: string;
  order_code: string;
  customer_name: string;
  product_summary: string;
  total_amount_vnd: number | null;
  status: string;
  created_at: string;
}

export interface ReportSummaryResponse {
  total_draft_orders: number;
  confirmed_orders: number;
  pending_orders: number;
  rejected_orders: number;
  cancelled_orders: number;
  total_revenue_vnd: number;
  conversion_rate_percent: number;
  total_sale_posts: number;
  total_comments: number;
  total_comments_processed: number;
  total_customers: number;
  customer_tier_breakdown: Record<string, number>;
  field_error_breakdown: Record<string, number>;
  daily_series: DailyMetricPoint[];
  top_products: TopProductStat[];
  recent_comments: RecentCommentSummary[];
  recent_orders: RecentOrderSummary[];
}
