import { list, del } from '@vercel/blob';
import { authenticated, noStoreJson, sameOrigin } from '@/lib/auth';
import { BLOB_PREFIX, displayName, isValidPathname } from '@/lib/files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!authenticated(request)) return noStoreJson({ error: 'Silakan login.' }, 401);
  try {
    const files = [];
    let cursor;
    let pages = 0;
    do {
      const page = await list({ prefix: BLOB_PREFIX, limit: 1000, ...(cursor ? { cursor } : {}) });
      for (const blob of page.blobs) {
        if (!isValidPathname(blob.pathname)) continue;
        files.push({
          pathname: blob.pathname,
          name: displayName(blob.pathname),
          size: blob.size,
          uploadedAt: blob.uploadedAt,
        });
      }
      cursor = page.hasMore ? page.cursor : undefined;
      pages++;
    } while (cursor && pages < 20); // Safety guard: cap 20,000 files per response.
    files.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    return noStoreJson({ files, truncated: Boolean(cursor) });
  } catch (error) {
    console.error('Blob list error', error);
    return noStoreJson({ error: 'Gagal memuat file. Pastikan Vercel Blob sudah tersambung.' }, 500);
  }
}

export async function DELETE(request) {
  if (!authenticated(request)) return noStoreJson({ error: 'Silakan login.' }, 401);
  if (!sameOrigin(request)) return noStoreJson({ error: 'Permintaan ditolak.' }, 403);
  try {
    const body = await request.json();
    if (!isValidPathname(body?.pathname)) return noStoreJson({ error: 'File tidak valid.' }, 400);
    await del(body.pathname);
    return noStoreJson({ ok: true });
  } catch (error) {
    console.error('Blob delete error', error);
    return noStoreJson({ error: 'File gagal dihapus.' }, 500);
  }
}
