import { ConversationStatus } from '../../../helper/enums/ConversationStatus';
import { MessageSenderType } from '../../../helper/enums/MessageSenderType';

export interface ConversationMessageResponse {
  id: string;
  sender_type: MessageSenderType;
  sender_name: string | null;
  message_text: string;
  intent: string | null;
  sent_at: string;
}

export interface ConversationSessionResponse {
  id: string;
  channel: string;
  external_thread_id: string | null;
  customer_name: string;
  status: ConversationStatus;
  assigned_to: string | null;
  linked_draft_order_id: string | null;
  last_message_at: string | null;
  messages: ConversationMessageResponse[];
}
