import { ConversationStatus } from '../../../helper/enums/ConversationStatus';
import { MessageSenderType } from '../../../helper/enums/MessageSenderType';
import { LlmOptionsRequest } from '../Extraction/LlmOptionsRequest';

export interface CreateConversationRequest {
  channel?: string;
  customer_name: string;
  initial_message?: string;
  assigned_to?: string;
}

export interface UpdateConversationStatusRequest {
  status: ConversationStatus;
  assigned_to?: string;
}

export interface AppendConversationMessageRequest {
  sender_type: MessageSenderType;
  sender_name?: string;
  message_text: string;
  intent?: string;
  is_ai_suggested?: boolean;
}

export interface ConversationAiAssistRequest {
  selected_message_ids?: string[];
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}
