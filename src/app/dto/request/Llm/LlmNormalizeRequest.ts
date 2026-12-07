import { LlmOptionsRequest } from '../Extraction/LlmOptionsRequest';

export interface LlmNormalizeRequest {
  text: string;
  llm?: LlmOptionsRequest;
}
