import { authenticated, isConfigured, noStoreJson } from '@/lib/auth';

export async function GET(request) {
  return noStoreJson({ authenticated: authenticated(request), configured: isConfigured() });
}
