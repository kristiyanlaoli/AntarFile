import { issueSignedToken, presignUrl } from '@vercel/blob';
import { authenticated, noStoreJson } from '@/lib/auth';
import { isValidPathname } from '@/lib/files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!authenticated(request)) return noStoreJson({ error: 'Silakan login.' }, 401);
  const pathname = new URL(request.url).searchParams.get('pathname');
  if (!isValidPathname(pathname)) return noStoreJson({ error: 'File tidak valid.' }, 400);
  try {
    // A short-lived direct download is better for very large private files than
    // streaming through a Vercel Function (which may time out / be expensive).
    const validUntil = Date.now() + 5 * 60 * 1000;
    const token = await issueSignedToken({ pathname, operations: ['get'], validUntil });
    const { presignedUrl } = await presignUrl(token, { pathname, operation: 'get', validUntil });
    return noStoreJson({ url: presignedUrl });
  } catch (error) {
    console.error('Blob signed URL error:', error);
    return noStoreJson({ error: 'Gagal membuat link download.' }, 500);
  }
}
