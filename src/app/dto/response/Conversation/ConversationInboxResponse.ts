import { ConversationStatus } from '../../../helper/enums/ConversationStatus';
import { MessageSenderType } from '../../../helper/enums/MessageSenderType';
import { OrderStatus } from '../../../helper/enums/OrderStatus';
import {
  ConversationAiAssistResponse,
  MultiTurnExtractResponse
} from '../Extraction/ExtractionResponse';

export interface ConversationMessageResponse {
  id: string;
  sender_type: MessageSenderType;
  sender_name: string | null;
  message_text: string;
  intent: string | null;
  external_message_id?: string | null;
  is_ai_suggested?: boolean;
  order_round?: number;
  sent_at: string;
}

export interface ConversationSessionResponse {
  id: string;
  channel: string;
  external_thread_id: string | null;
  customer_id: string | null;
  customer_name: string;
  status: ConversationStatus;
  assigned_to: string | null;
  linked_draft_order_id: string | null;
  linked_draft_order_code: string | null;
  linked_draft_order_status?: OrderStatus | null;
  previous_draft_order_id?: string | null;
  previous_draft_order_code?: string | null;
  previous_draft_order_status?: OrderStatus | null;
  previous_order_summary?: string | null;
  previous_customer_name?: string | null;
  previous_phone?: string | null;
  previous_shipping_address?: string | null;
  unread_count: number;
  last_message_preview: string | null;
  ai_summary: string | null;
  ai_last_intent: string | null;
  ai_suggested_reply: string | null;
  last_extracted_json: string | null;
  current_order_round?: number;
  last_message_at: string | null;
  messages: ConversationMessageResponse[] | null;
}

export interface ConversationAiWorkspaceResponse {
  conversation: ConversationSessionResponse;
  llm_assist: ConversationAiAssistResponse;
  m3_extraction: MultiTurnExtractResponse;
}
