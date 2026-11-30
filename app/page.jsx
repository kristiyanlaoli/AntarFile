"use client";
import { useState, useEffect, useRef } from "react";
async function api(path, method = "GET", data) {
  const r = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    ...(data
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {}),
  });
  const j = await r.json();
  if (!r.ok) throw Error(j.error || "Request failed");
  return j;
}
function send(url, file, progress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("Content-Type", "application/octet-stream");
    x.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
    };
    x.onload = () =>
      x.status >= 200 && x.status < 300
        ? resolve()
        : reject(Error("Google Drive upload: HTTP " + x.status));
    x.onerror = () =>
      reject(Error("Upload gagal: koneksi atau izin CORS Google Drive."));
    x.onabort = () => reject(Error("Upload dibatalkan."));
    x.send(file);
  });
}
function size(n) {
  if (!n) return "0 B";
  const i = Math.min(3, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${["B", "KB", "MB", "GB"][i]}`;
}
export default function Page() {
  const [ready, R] = useState(false),
    [logged, L] = useState(false),
    [password, P] = useState(""),
    [files, F] = useState([]),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [upload, U] = useState(null),
    [drag, D] = useState(false);
  const [copied, C] = useState(null),
    [copying, K] = useState(null),
    [manual, M] = useState(null);
  const picker = useRef(null);
  const lock = useRef(false);
  async function refresh() {
    try {
      F((await api("files")).files);
    } catch (e) {
      E(e.message);
    }
  }
  useEffect(() => {
    api("session")
      .then((j) => {
        L(j.authenticated);
        if (!j.configured) E("Konfigurasi server belum lengkap.");
      })
      .catch((e) => E(e.message))
      .finally(() => R(true));
  }, []);
  useEffect(() => {
    if (!logged) return;
    refresh();
    const fn = () => refresh();
    window.addEventListener("focus", fn);
    const t = setInterval(fn, 15000);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", fn);
    };
  }, [logged]);
  async function login(e) {
    e.preventDefault();
    E("");
    B(true);
    try {
      await api("login", "POST", { password });
      P("");
      L(true);
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  async function add(list) {
    if (lock.current) return;
    lock.current = true;
    B(true);
    E("");
    const errors = [];
    for (const f of Array.from(list)) {
      try {
        U({ name: f.name, p: 0 });
        const j = await api("upload", "POST", { name: f.name, size: f.size });
        if (j.url) await send(j.url, f, (p) => U({ name: f.name, p }));
      } catch (e) {
        errors.push(`${f.name}: ${e.message}`);
      }
    }
    U(null);
    B(false);
    lock.current = false;
    await refresh();
    if (errors.length) E(errors.join("\n"));
  }
  async function download(f) {
    E("");
    try {
      const j = await api("download-link", "POST", { id: f.id });
      window.location.assign(j.url);
    } catch (e) {
      E(e.message);
    }
  }
  async function copyLink(f) {
    E("");
    C(null);
    M(null);
    K(f.id);
    const link = api("download-link", "POST", { id: f.id }).then((j) => j.url);
    try {
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              "text/plain": link.then(
                (url) => new Blob([url], { type: "text/plain" }),
              ),
            }),
          ]);
          C(f.id);
          return;
        } catch {}
      }
      const url = await link;
      try {
        await navigator.clipboard.writeText(url);
        C(f.id);
      } catch {
        M(url);
      }
    } catch (e) {
      E(e.message);
    } finally {
      K(null);
    }
  }
  async function remove(f) {
    if (!confirm(`Hapus permanen ${f.name} dari Google Drive?`)) return;
    try {
      await api("files", "DELETE", { id: f.id });
      await refresh();
    } catch (e) {
      E(e.message);
    }
  }
  if (!ready) return <main>Loading…</main>;
  return (
    <main>
      <header>
        <h1>Antarfile</h1>
        {logged && (
          <button
            className="quiet"
            disabled={busy}
            onClick={async () => {
              try {
                await api("logout", "POST");
                L(false);
                F([]);
                E("");
                C(null);
                M(null);
              } catch (e) {
                E(e.message);
              }
            }}
          >
            Logout
          </button>
        )}
      </header>
      {!logged ? (
        <form onSubmit={login}>
          <input
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => P(e.target.value)}
          />
          <button className="primary" disabled={busy}>
            Login
          </button>
        </form>
      ) : (
        <>
          <section
            className={"drop " + (drag ? "drag" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              D(true);
            }}
            onDragLeave={() => D(false)}
            onDrop={(e) => {
              e.preventDefault();
              D(false);
              add(e.dataTransfer.files);
            }}
          >
            <p>Drop files here</p>
            <small>Any file format</small>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                add(e.target.files);
                e.target.value = "";
              }}
            />
            <button
              className="primary"
              disabled={busy}
              onClick={() => picker.current.click()}
            >
              Choose files
            </button>
            {upload && (
              <div className="progress">
                <small>
                  {upload.name} · {upload.p}%
                </small>
                <progress max="100" value={upload.p} />
              </div>
            )}
          </section>
          <div className="heading">
            <h2>
              Files <small>({files.length})</small>
            </h2>
            <button className="quiet" onClick={refresh}>
              Refresh
            </button>
          </div>
          {!files.length && <p className="empty">No files yet.</p>}
          {files.map((f) => (
            <div className="file" key={f.id}>
              <div className="filename">
                <strong>{f.name}</strong>
                <small>{size(f.size)}</small>
              </div>
              <button className="quiet" onClick={() => download(f)}>
                Download
              </button>
              <button
                className="quiet"
                disabled={copying !== null}
                onClick={() => copyLink(f)}
                title="Anyone with the link can download"
                aria-label={"Copy download link for " + f.name}
              >
                {copying === f.id
                  ? "Copying…"
                  : copied === f.id
                    ? "Copied!"
                    : "Copy link"}
              </button>
              <button
                className="quiet delete"
                onClick={() => remove(f)}
                aria-label={"Delete " + f.name}
              >
                ×
              </button>
            </div>
          ))}
          {manual && (
            <section>
              <p>
                <small>Copy this download link manually:</small>
              </p>
              <input
                aria-label="Download link"
                readOnly
                value={manual}
                onFocus={(e) => e.target.select()}
                style={{ width: "100%", padding: 8 }}
              />
              <button className="quiet" onClick={() => M(null)}>
                Close
              </button>
            </section>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <footer>Powered by Google Drive</footer>
    </main>
  );
}
