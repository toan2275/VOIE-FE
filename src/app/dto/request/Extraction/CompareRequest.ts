import { LlmOptionsRequest } from './LlmOptionsRequest';
import { TurnInputRequest } from './TurnInputRequest';

export interface CompareRequest {
  text?: string;
  turns?: TurnInputRequest[];
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}
