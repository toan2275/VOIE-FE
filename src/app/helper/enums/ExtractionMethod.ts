export type ExtractionMethod =
  | 'M1_baseline_regex'
  | 'M2_ner_perceptron'
  | 'M3_hybrid_ner_norm';

export const EXTRACTION_METHODS: ExtractionMethod[] = [
  'M3_hybrid_ner_norm',
  'M2_ner_perceptron',
  'M1_baseline_regex'
];
