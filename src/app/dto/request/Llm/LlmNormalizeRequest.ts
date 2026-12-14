import { LlmOptionsRequest } from '../Extraction/LlmOptionsRequest';

export interface LlmNormalizeRequest {
  text: string;
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}
