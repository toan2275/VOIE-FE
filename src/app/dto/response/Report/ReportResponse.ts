export type DashboardRange = 'today' | '7d' | '30d' | 'all';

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
  cancelled_orders?: number;
  total_revenue_vnd?: number;
  conversion_rate_percent?: number;
  total_sale_posts: number;
  total_comments?: number;
  total_comments_processed: number;
  total_customers: number;
  customer_tier_breakdown?: Record<string, number>;
  field_error_breakdown: Record<string, number>;
  daily_series?: DailyMetricPoint[];
  top_products?: TopProductStat[];
  recent_comments?: RecentCommentSummary[];
  recent_orders?: RecentOrderSummary[];
}

export interface DashboardKpiMetrics {
  total_comments: number;
  previous_comments: number;
  comments_delta_percent: number | null;
  total_orders: number;
  previous_orders: number;
  orders_delta_percent: number | null;
  confirmed_orders: number;
  pending_orders: number;
  rejected_or_cancelled_orders: number;
  comment_orders: number;
  confirmed_revenue_vnd: number;
  previous_confirmed_revenue_vnd: number;
  revenue_delta_percent: number | null;
  pipeline_revenue_vnd: number;
  close_rate_percent: number;
  close_rate_delta_points: number | null;
  total_posts: number;
  active_conversations: number;
}

export interface DashboardChartPoint {
  bucket_key: string;
  date_label: string;
  order_count: number;
  confirmed_order_count: number;
  revenue_vnd: number;
  revenue_millions: number;
}

export interface DashboardTopProduct {
  rank: number;
  sku: string;
  product_name: string;
  category_code: string;
  image_url: string | null;
  sold_quantity: number;
  pending_quantity: number;
  revenue_vnd: number;
  share_percent: number;
}

export interface DashboardFeaturedComment {
  id: string;
  sale_post_id: string | null;
  post_code: string | null;
  post_title: string | null;
  author_name: string;
  comment_text: string;
  intent: string;
  reply_status: string;
  draft_order_id: string | null;
  draft_order_code: string | null;
  draft_order_status: string | null;
  created_at: string;
}

export interface DashboardRecentOrder {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string | null;
  product_summary: string;
  item_count: number;
  total_amount_vnd: number | null;
  status: string;
  extraction_engine: string | null;
  created_at: string;
}

export interface DashboardRecentPost {
  id: string;
  post_code: string;
  title: string;
  platform: string | null;
  status: string | null;
  product_sku: string | null;
  product_name: string | null;
  image_url: string | null;
  price_vnd: number | null;
  comment_count: number;
  order_comment_count: number;
  created_at: string;
}

export interface ReportDashboardResponse {
  range: DashboardRange;
  range_label: string;
  generated_at: string;
  kpis: DashboardKpiMetrics;
  chart_points: DashboardChartPoint[];
  top_products: DashboardTopProduct[];
  featured_comments: DashboardFeaturedComment[];
  recent_orders: DashboardRecentOrder[];
  recent_posts: DashboardRecentPost[];
}
