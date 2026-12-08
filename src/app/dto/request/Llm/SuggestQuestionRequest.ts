import { LlmOptionsRequest } from '../Extraction/LlmOptionsRequest';

export interface SuggestQuestionRequest {
  field: string;
  status: string;
  raw_value?: string;
  customer_name?: string;
  llm?: LlmOptionsRequest;
}
