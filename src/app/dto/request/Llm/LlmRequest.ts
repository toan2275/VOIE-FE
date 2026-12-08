import { LlmOptionsRequest } from '../Extraction/ExtractionRequest';

export interface LlmNormalizeRequest {
  text: string;
  llm?: LlmOptionsRequest;
}

export interface SuggestQuestionRequest {
  field: string;
  status: string;
  raw_value?: string;
  customer_name?: string;
  llm?: LlmOptionsRequest;
}
