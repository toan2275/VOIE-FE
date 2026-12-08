interface VoieRuntimeEnv {
  API_URL?: string;
  ENABLE_DEMO_LOGIN?: boolean | string;
}

interface Window {
  __VOIE_ENV__?: VoieRuntimeEnv;
  __WHS_ENV__?: VoieRuntimeEnv;
}
