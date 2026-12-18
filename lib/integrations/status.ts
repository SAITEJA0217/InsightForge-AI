export type IntegrationStatus =
  | 'real_success'
  | 'missing_credentials'
  | 'auth_failure'
  | 'network_api_failure'
  | 'local_fallback';

export interface IntegrationResult {
  success: boolean;
  status: IntegrationStatus;
  message: string;
  fileId?: string;
}

export function classifyIntegrationError(error: unknown): 'auth_failure' | 'network_api_failure' {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  if (
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('unauthorized') ||
    msg.includes('invalid_grant') ||
    msg.includes('invalid api key') ||
    msg.includes('api key not valid') ||
    msg.includes('permission') ||
    msg.includes('credentials')
  ) {
    return 'auth_failure';
  }
  return 'network_api_failure';
}
