import { authenticated, sameOrigin, noStoreJson } from "@/lib/auth";
import { token, drive, failure } from "@/lib/drive";
export const runtime = "nodejs";
export async function POST(req) {
  if (!authenticated(req) || !sameOrigin(req))
    return noStoreJson({ error: "Akses ditolak." }, 401);
  try {
    const { name, size } = await req.json();
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 255 ||
      !Number.isSafeInteger(size) ||
      size < 0 ||
      size > 5e12
    )
      return noStoreJson({ error: "File tidak valid." }, 400);
    // Force binary storage, including HTML and Google-native MIME names.
    const metadata = {
      name,
      mimeType: "application/octet-stream",
      parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
      appProperties: { antarfile: "v2" },
    };
    if (size === 0) {
      const f = await drive("/files?fields=id", {
        method: "POST",
        body: JSON.stringify(metadata),
      });
      return noStoreJson({ id: f.id });
    }
    const origin = req.headers.get("origin");
    const r = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + (await token()),
          "Content-Type": "application/json",
          "X-Upload-Content-Type": "application/octet-stream",
          "X-Upload-Content-Length": String(size),
          ...(origin ? { Origin: origin } : {}),
        },
        body: JSON.stringify(metadata),
      },
    );
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw Error(j.error?.message || `Drive HTTP ${r.status}`);
    }
    const url = r.headers.get("location");
    if (!url || new URL(url).origin !== "https://www.googleapis.com")
      throw Error("Sesi upload Google tidak valid.");
    return noStoreJson({ url });
  } catch (e) {
    return noStoreJson({ error: failure(e) }, 500);
  }
}
