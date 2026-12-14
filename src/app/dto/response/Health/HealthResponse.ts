export interface LlmStatusResponse {
  gemini_configured: boolean;
  openai_configured: boolean;
  offline_fallback_available: boolean;
  active_default_provider?: string;
}

export interface HealthResponse {
  service: string;
  status: string;
  default_method: string;
  products_count: number;
  categories_count: number;
  llm: LlmStatusResponse;
  timestamp: string;
}
