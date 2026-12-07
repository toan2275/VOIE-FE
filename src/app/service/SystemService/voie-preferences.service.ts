import { Injectable } from '@angular/core';
import { ExtractionMethod } from '../../helper/enums/ExtractionMethod';
import { LlmOptionsRequest } from '../../dto/request/Extraction/ExtractionRequest';

export interface VoiePreferences {
  defaultMethod: ExtractionMethod;
  defaultUseLlm: boolean;
  llmProvider: 'auto' | 'gemini' | 'openai';
  llmModel: string;
  llmApiKey: string;
}

const PREFS_KEY = 'voie.preferences';

const DEFAULT_PREFERENCES: VoiePreferences = {
  defaultMethod: 'M3_hybrid_ner_norm',
  defaultUseLlm: false,
  llmProvider: 'auto',
  llmModel: '',
  llmApiKey: ''
};

@Injectable({
  providedIn: 'root'
})
export class VoiePreferencesService {
  getPreferences(): VoiePreferences {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) {
        return { ...DEFAULT_PREFERENCES };
      }
      const parsed = JSON.parse(raw) as Partial<VoiePreferences>;
      return {
        defaultMethod: parsed.defaultMethod || DEFAULT_PREFERENCES.defaultMethod,
        defaultUseLlm: Boolean(parsed.defaultUseLlm),
        llmProvider: parsed.llmProvider || 'auto',
        llmModel: parsed.llmModel || '',
        llmApiKey: parsed.llmApiKey || ''
      };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  }

  savePreferences(prefs: VoiePreferences): void {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }

  resetPreferences(): VoiePreferences {
    const defaults = { ...DEFAULT_PREFERENCES };
    this.savePreferences(defaults);
    return defaults;
  }

  buildLlmOptions(override?: Partial<VoiePreferences>): LlmOptionsRequest | undefined {
    const prefs = { ...this.getPreferences(), ...(override || {}) };
    const options: LlmOptionsRequest = {};
    if (prefs.llmProvider && prefs.llmProvider !== 'auto') {
      options.provider = prefs.llmProvider;
    }
    if (prefs.llmModel?.trim()) {
      options.model = prefs.llmModel.trim();
    }
    if (prefs.llmApiKey?.trim()) {
      options.api_key = prefs.llmApiKey.trim();
    }
    return Object.keys(options).length > 0 ? options : undefined;
  }
}
