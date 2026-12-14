import { LlmOptionsRequest } from '../Extraction/LlmOptionsRequest';
import { SuggestOrderItemRequest } from './LlmRequest';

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
