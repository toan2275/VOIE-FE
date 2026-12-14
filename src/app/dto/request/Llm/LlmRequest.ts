import { LlmOptionsRequest } from '../Extraction/LlmOptionsRequest';
import { TurnInputRequest } from '../Extraction/TurnInputRequest';

export interface LlmNormalizeRequest {
  text: string;
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}

export interface SuggestOrderItemRequest {
  raw_product_text?: string;
  sku?: string;
  color?: string;
  size?: string;
  quantity?: number | null;
  unit_price_vnd?: number | null;
}

export interface SuggestQuestionRequest {
  field: string;
  status: string;
  raw_value?: string;
  customer_name?: string;
  shipping_address?: string;
  phone?: string;
  items?: SuggestOrderItemRequest[];
  total_amount_vnd?: number | null;
  out_of_stock?: boolean;
  llm?: LlmOptionsRequest;
}

export interface AssistConversationRequest {
  conversation_id?: string;
  customer_name?: string;
  turns: TurnInputRequest[];
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}
