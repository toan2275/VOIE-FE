import { ExtractionMethod } from '../../../helper/enums/ExtractionMethod';

export interface LlmOptionsRequest {
  provider?: string;
  api_key?: string;
  model?: string;
}

export interface TurnInputRequest {
  id?: string;
  text: string;
}

export interface ExtractRequest {
  text: string;
  method?: ExtractionMethod;
  use_llm: boolean;
  llm?: LlmOptionsRequest;
}

export interface ExtractTurnsRequest {
  turns: TurnInputRequest[];
  method?: ExtractionMethod;
  use_llm: boolean;
  llm?: LlmOptionsRequest;
}

export interface CompareRequest {
  text?: string;
  turns?: TurnInputRequest[];
  use_llm: boolean;
  llm?: LlmOptionsRequest;
}
