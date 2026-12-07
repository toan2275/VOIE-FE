const rawEnvUrl =
  typeof window !== 'undefined'
    ? ((window as any).__VOIE_ENV__?.API_URL || (window as any).__WHS_ENV__?.API_URL)
    : undefined;

const resolvedUrl =
  rawEnvUrl && typeof rawEnvUrl === 'string' && !rawEnvUrl.includes('${')
    ? rawEnvUrl.trim()
    : 'http://localhost:8080/api/v1/';

export class BaseURL {
  public static readonly API_URL: string = resolvedUrl.endsWith('/')
    ? resolvedUrl
    : `${resolvedUrl}/`;
}
