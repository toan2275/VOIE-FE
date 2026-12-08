import { ExtractionMethod } from '../../../helper/enums/ExtractionMethod';
import { LlmOptionsRequest } from './LlmOptionsRequest';

export interface ExtractRequest {
  text: string;
  method?: ExtractionMethod;
  use_llm?: boolean;
  llm?: LlmOptionsRequest;
}
