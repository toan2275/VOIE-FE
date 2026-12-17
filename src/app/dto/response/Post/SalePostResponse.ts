import { CommentIntent } from '../../../helper/enums/CommentIntent';
import { CommentReplyStatus } from '../../../helper/enums/CommentReplyStatus';
import { OrderStatus } from '../../../helper/enums/OrderStatus';
import { PostPlatform } from '../../../helper/enums/PostPlatform';
import { PostStatus } from '../../../helper/enums/PostStatus';

export interface SalePostResponse {
  id: string;
  post_code: string;
  external_post_id: string | null;
  platform: PostPlatform;
  product_sku: string | null;
  product_name: string | null;
  category_code: string | null;
  image_url?: string | null;
  image_urls?: string[];
  title: string;
  content: string;
  price_vnd: number | null;
  auto_reply_enabled: boolean;
  auto_create_order_enabled: boolean;
  status: PostStatus;
  comment_count: number;
  pending_comment_count: number;
  order_comment_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChannelStatusSummaryResponse {
  facebook_connected: boolean;
  connected_channel_count: number;
  webhook_enabled_count: number;
  connected_page_names: string[];
}

export interface PostCommentResponse {
  id: string;
  sale_post_id: string;
  post_code: string;
  parent_comment_id: string | null;
  draft_order_id: string | null;
  draft_order_code: string | null;
  draft_order_status: OrderStatus | null;
  external_comment_id: string | null;
  platform: PostPlatform;
  author_name: string;
  author_external_id: string | null;
  comment_text: string;
  intent: CommentIntent;
  reply_status: CommentReplyStatus;
  ai_reply_text: string | null;
  ai_provider_used: string | null;
  ai_confidence_note: string | null;
  extracted_fields: Record<string, unknown> | null;
  fb_reply_comment_id: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface PublicPostCommentResponse {
  id: string;
  sale_post_id: string;
  parent_comment_id: string | null;
  author_name: string;
  comment_text: string;
  shop_reply_text: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface ShopInboxMessageItem {
  id: string;
  sender_type: 'CUSTOMER' | 'STAFF' | 'SYSTEM';
  sender_name: string | null;
  message_text: string;
  sent_at: string;
}

export interface ShopInboxSessionResponse {
  conversation_id: string;
  thread_token: string | null;
  sale_post_id: string;
  comment_id: string | null;
  post_code: string;
  post_title: string;
  customer_name: string;
  status: string;
  linked_draft_order_code: string | null;
  messages: ShopInboxMessageItem[];
}
