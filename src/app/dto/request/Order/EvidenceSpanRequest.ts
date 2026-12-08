import { EntityLabel } from '../../../helper/enums/EntityLabel';

export interface EvidenceSpanRequest {
  label: EntityLabel;
  start_offset: number;
  end_offset: number;
  span_text: string;
  confidence?: number;
}
