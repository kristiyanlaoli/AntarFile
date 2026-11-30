import { handleUpload } from '@vercel/blob/client';
import { authenticated, noStoreJson, sameOrigin } from '@/lib/auth';
import { isValidPathname } from '@/lib/files';

export const runtime = 'nodejs';

export async function POST(request) {
  let body;
  try { body = await request.json(); }
  catch { return noStoreJson({ error: 'Permintaan upload tidak valid.' }, 400); }

  // The blob completion callback is authenticated by the SDK, not the user's cookie.
  // Only client-token requests must have our signed user session.
  if (body?.type === 'blob.generate-client-token' && (!authenticated(request) || !sameOrigin(request))) {
    return noStoreJson({ error: 'Silakan login terlebih dahulu.' }, 401);
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!authenticated(request) || !sameOrigin(request)) throw new Error('Akses ditolak.');
        if (!isValidPathname(pathname)) throw new Error('Nama file tidak valid.');
        return {
          addRandomSuffix: false, // UUID is already included in the client pathname.
          maximumSizeInBytes: 5_000_000_000_000, // Storage hard limit; Hobby quota is much smaller.
        };
      },
      onUploadCompleted: async () => {
        // No database needed: files are discovered via Blob's list() API.
      },
    });
    return noStoreJson(result);
  } catch (error) {
    console.error('Upload token error:', error);
    return noStoreJson({ error: error instanceof Error ? error.message : 'Upload gagal.' }, 400);
  }
}
