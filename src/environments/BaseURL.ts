const rawEnv =
  typeof window !== 'undefined'
    ? ((window as any).__VOIE_ENV__ || (window as any).__WHS_ENV__ || {})
    : {};

const rawEnvUrl = rawEnv?.API_URL;

const resolvedUrl =
  rawEnvUrl && typeof rawEnvUrl === 'string' && !rawEnvUrl.includes('${')
    ? rawEnvUrl.trim()
    : 'http://localhost:8080/api/v1/';

const rawDemoFlag = rawEnv?.ENABLE_DEMO_LOGIN;
const resolvedDemoFlag =
  rawDemoFlag === true ||
  (typeof rawDemoFlag === 'string' && !rawDemoFlag.includes('${') && rawDemoFlag.trim().toLowerCase() === 'true');

export class BaseURL {
  public static readonly API_URL: string = resolvedUrl.endsWith('/')
    ? resolvedUrl
    : `${resolvedUrl}/`;

  public static readonly ENABLE_DEMO_LOGIN: boolean = resolvedDemoFlag;
}
