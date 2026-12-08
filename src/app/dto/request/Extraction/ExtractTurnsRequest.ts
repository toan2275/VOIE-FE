import { ExtractionMethod } from '../../../helper/enums/ExtractionMethod';
import { LlmOptionsRequest } from './LlmOptionsRequest';
import { TurnInputRequest } from './TurnInputRequest';

export interface ExtractTurnsRequest {
  turns: TurnInputRequest[];
  method?: ExtractionMethod;
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}
