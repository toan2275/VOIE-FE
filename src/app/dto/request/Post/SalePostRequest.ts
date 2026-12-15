import { PostPlatform } from '../../../helper/enums/PostPlatform';
import { PostStatus } from '../../../helper/enums/PostStatus';
import { LlmOptionsRequest } from '../Extraction/ExtractionRequest';

export interface CreateSalePostRequest {
  post_code?: string;
  external_post_id?: string;
  platform?: PostPlatform;
  product_sku?: string;
  title: string;
  content: string;
  price_vnd?: number | null;
  auto_reply_enabled?: boolean;
  auto_create_order_enabled?: boolean;
  status?: PostStatus;
  publish_to_facebook?: boolean;
}

export interface UpdateSalePostRequest {
  external_post_id?: string;
  platform?: PostPlatform;
  product_sku?: string;
  title?: string;
  content?: string;
  price_vnd?: number | null;
  auto_reply_enabled?: boolean;
  auto_create_order_enabled?: boolean;
  status?: PostStatus;
  publish_to_facebook?: boolean;
}

export interface CreatePostCommentRequest {
  author_name: string;
  comment_text: string;
  parent_comment_id?: string | null;
  use_llm?: boolean;
}

export interface ApproveCommentReplyRequest {
  reply_text?: string;
}

export interface RegenerateCommentReplyRequest {
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}

export interface OpenShopInboxRequest {
  customer_name?: string;
  thread_token?: string;
  initial_message?: string;
}

export interface SendShopInboxMessageRequest {
  author_name?: string;
  thread_token?: string;
  message_text: string;
}
