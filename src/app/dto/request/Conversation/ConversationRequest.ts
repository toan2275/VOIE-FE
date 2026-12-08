import { MessageSenderType } from '../../../helper/enums/MessageSenderType';

export interface AppendConversationMessageRequest {
  sender_type: MessageSenderType;
  sender_name?: string;
  message_text: string;
  intent?: string;
}
