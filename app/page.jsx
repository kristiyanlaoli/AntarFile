'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import {
  ArrowDownToLine, ArrowLeftRight, ArrowRight, Check, CheckCircle2,
  ChevronDown, CircleAlert, Cloud, CloudUpload, File,
  FileArchive, FileAudio2, FileImage, FileSpreadsheet, FileText,
  FileVideo2, FolderOpen, HardDrive, Laptop2, LockKeyhole,
  LogOut, Menu, Plus, RefreshCw, Search,
  ShieldCheck, Smartphone, Sparkles, Trash2,
  Wifi, X,
} from 'lucide-react';

const MAX_BLOB_BYTES = 5_000_000_000_000;
const MULTIPART_THRESHOLD = 100 * 1024 * 1024;

function sizeText(size) {
  if (!Number.isFinite(size) || size < 0) return '—';
  if (size === 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(size) / Math.log(k)), units.length - 1);
  return `${(size / k ** i).toLocaleString('id-ID', { maximumFractionDigits: i === 0 ? 0 : 1 })} ${units[i]}`;
}

function dateText(date) {
  try { return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date)); }
  catch { return '—'; }
}

function typeInfo(name) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (['pdf', 'txt', 'doc', 'docx', 'odt', 'rtf'].includes(ext)) return { Icon: FileText, style: 'file-red', label: ext.toUpperCase() };
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic', 'bmp', 'tiff'].includes(ext)) return { Icon: FileImage, style: 'file-purple', label: ext.toUpperCase() };
  if (['xls', 'xlsx', 'csv', 'ods'].includes(ext)) return { Icon: FileSpreadsheet, style: 'file-green', label: ext.toUpperCase() };
  if (['zip', 'rar', '7z', 'tar', 'gz', 'iso'].includes(ext)) return { Icon: FileArchive, style: 'file-amber', label: ext.toUpperCase() };
  if (['mp4', 'mov', 'mkv', 'avi', 'webm', 'mpeg'].includes(ext)) return { Icon: FileVideo2, style: 'file-indigo', label: ext.toUpperCase() };
  if (['mp3', 'wav', 'aac', 'flac', 'm4a'].includes(ext)) return { Icon: FileAudio2, style: 'file-pink', label: ext.toUpperCase() };
  return { Icon: File, style: 'file-blue', label: ext ? ext.toUpperCase().slice(0, 8) : 'FILE' };
}

function FileBadge({ name, small = false }) {
  const { Icon, style } = typeInfo(name);
  return <div className={`file-badge ${style} ${small ? 'file-badge-sm' : ''}`}><Icon size={small ? 18 : 23} strokeWidth={1.85} /></div>;
}

async function api(url, options) {
  const res = await fetch(url, { cache: 'no-store', credentials: 'same-origin', ...options });
  let payload;
  try { payload = await res.json(); } catch { payload = {}; }
  if (!res.ok) {
    const error = new Error(payload.error || 'Terjadi kesalahan jaringan.');
    error.status = res.status;
    throw error;
  }
  return payload;
}

function Brand({ onClick }) {
  return <button type="button" className="brand" onClick={onClick} aria-label="Antarfile, halaman utama">
    <span className="brand-logo"><ArrowLeftRight size={22} strokeWidth={2.7} /></span>
    <span className="brand-name">antar<span>file</span><i>.</i></span>
  </button>;
}

function Login({ onSuccess, configured }) {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (!password) return;
    setBusy(true);
    setError('');
    try {
      await api('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  return <div className="login-page">
    <div className="login-ambient login-ambient-a" />
    <div className="login-ambient login-ambient-b" />
    <header className="login-header"><Brand /><span className="login-head-note"><ShieldCheck size={15} /> Private workspace</span></header>
    <div className="login-shell">
      <section className="login-story">
        <div className="story-pill"><span className="online-dot" /> Cara baru pindah file</div>
        <h1>File kamu.<br /><span>Di mana saja.</span></h1>
        <p>Upload dari laptop, ambil lagi dari HP. Semua file tersimpan di satu tempat privat tanpa ribet kirim-kirim chat.</p>
        <div className="login-illustration">
          <div className="illus-device illus-laptop"><Laptop2 size={43} /><span>Laptop</span></div>
          <div className="illus-beam"><span className="beam-dot" /><div className="illus-cloud"><Cloud size={30} /><small>Secure cloud</small></div><span className="beam-dot" /></div>
          <div className="illus-device illus-phone"><Smartphone size={38} /><span>HP / Tablet</span></div>
        </div>
        <div className="story-checks"><span><CheckCircle2 size={16} /> Semua format file</span><span><CheckCircle2 size={16} /> File besar</span><span><CheckCircle2 size={16} /> Semua device</span></div>
      </section>
      <div className="login-card">
        <span className="login-icon"><LockKeyhole size={25} /></span>
        <div className="login-overline">RUANG PRIBADI</div>
        <h2>Selamat datang kembali</h2>
        <p>Masukkan password untuk mengakses file kamu.</p>
        <form onSubmit={submit}>
          <label className="field-label" htmlFor="password">Password website</label>
          <div className="password-wrap">
            <LockKeyhole size={18} />
            <input id="password" type={visible ? 'text' : 'password'} placeholder="Masukkan password..." autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'} className="text-toggle">{visible ? 'Sembunyi' : 'Lihat'}</button>
          </div>
          {configured === false && <div className="form-error"><CircleAlert size={16} /> SITE_PASSWORD dan SESSION_SECRET harus diatur di Vercel.</div>}
          {error && <div className="form-error" role="alert"><CircleAlert size={16} /> {error}</div>}
          <button className="btn btn-primary login-submit" disabled={busy || configured === false}>{busy ? 'Memeriksa...' : <>Masuk ke ruang file <ArrowRight size={18} /></>}</button>
        </form>
        <div className="login-foot"><ShieldCheck size={16} /> Dilindungi password & private storage</div>
      </div>
    </div>
    <footer className="login-footer">Antarfile · File transfer yang simpel dan privat</footer>
  </div>;
}

export default function Home() {
  const [auth, setAuth] = useState('checking');
  const [configured, setConfigured] = useState(true);
  const [files, setFiles] = useState([]);
  const [truncated, setTruncated] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [queue, setQueue] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [deleting, setDeleting] = useState('');
  const [downloading, setDownloading] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const inputRef = useRef(null);
  const toastTimer = useRef(null);

  const notice = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 4300);
  }, []);

  const refreshFiles = useCallback(async () => {
    setLoadingFiles(true);
    try {
      const data = await api('/api/files');
      setFiles(data.files || []);
      setTruncated(Boolean(data.truncated));
      setError('');
    } catch (err) {
      if (err.status === 401) setAuth('guest');
      setError(err.message);
    } finally { setLoadingFiles(false); }
  }, []);

  useEffect(() => {
    let active = true;
    api('/api/session').then((data) => {
      if (!active) return;
      setConfigured(data.configured);
      setAuth(data.authenticated ? 'logged' : 'guest');
    }).catch(() => { if (active) setAuth('guest'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (auth === 'logged') refreshFiles();
  }, [auth, refreshFiles]);

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  function enqueue(list) {
    const selected = Array.from(list || []);
    if (selected.length === 0) return;
    setQueue((prev) => [...prev, ...selected.map((file) => ({ id: crypto.randomUUID(), file, status: 'waiting', progress: 0 }))]);
    notice(`${selected.length} file siap diupload.`);
  }

  function onDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (!uploading) enqueue(event.dataTransfer.files);
  }

  function safeName(name) {
    const cleaned = name.replace(/[\\/?%*:|"<>\u0000-\u001f]/g, '_').trim();
    return (cleaned || 'file').slice(0, 200);
  }

  async function uploadAll() {
    if (uploading) return;
    const todo = queue.filter((item) => item.status === 'waiting' || item.status === 'error');
    if (!todo.length) return;
    setUploading(true);
    let succeeded = 0;
    for (const item of todo) {
      setQueue((prev) => prev.map((q) => q.id === item.id ? { ...q, status: 'uploading', progress: 0, message: '' } : q));
      try {
        if (item.file.size > MAX_BLOB_BYTES) throw new Error('File melampaui batas 5 TB Vercel Blob.');
        const pathname = `antarfile/${crypto.randomUUID()}--${safeName(item.file.name)}`;
        await upload(pathname, item.file, {
          access: 'private',
          handleUploadUrl: '/api/upload',
          multipart: item.file.size > MULTIPART_THRESHOLD,
          contentType: item.file.type || 'application/octet-stream',
          onUploadProgress: (p) => setQueue((prev) => prev.map((q) => q.id === item.id ? { ...q, progress: Math.round(p.percentage) } : q)),
        });
        setQueue((prev) => prev.map((q) => q.id === item.id ? { ...q, status: 'done', progress: 100 } : q));
        succeeded++;
      } catch (err) {
        console.error('Upload error', err);
        setQueue((prev) => prev.map((q) => q.id === item.id ? { ...q, status: 'error', message: err.message || 'Gagal upload.' } : q));
      }
    }
    setUploading(false);
    if (succeeded > 0) {
      notice(`${succeeded} file berhasil diupload!`);
      await refreshFiles();
    } else notice('Upload gagal. Periksa koneksi dan pengaturan Vercel Blob.');
  }

  async function downloadFile(file) {
    setDownloading(file.pathname);
    try {
      const result = await api(`/api/download-link?pathname=${encodeURIComponent(file.pathname)}`);
      const link = document.createElement('a');
      link.href = result.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
      notice('Link file dibuka. Untuk PDF/video, gunakan Save/Download jika muncul preview.');
    } catch (err) {
      notice(err.message);
    } finally { setDownloading(''); }
  }

  async function removeFile(file) {
    if (!window.confirm(`Hapus "${file.name}" secara permanen?`)) return;
    setDeleting(file.pathname);
    try {
      await api('/api/files', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pathname: file.pathname }) });
      setFiles((prev) => prev.filter((item) => item.pathname !== file.pathname));
      notice('File berhasil dihapus.');
    } catch (err) { notice(err.message); }
    finally { setDeleting(''); }
  }

  async function logOut() {
    try { await api('/api/logout', { method: 'POST' }); }
    catch { /* Still clear the current user interface. */ }
    setAuth('guest');
    setFiles([]);
    setQueue([]);
    setMobileNav(false);
  }

  const visibleFiles = useMemo(() => {
    const term = search.toLocaleLowerCase('id');
    const result = files.filter((file) => file.name.toLocaleLowerCase('id').includes(term));
    if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'largest') result.sort((a, b) => b.size - a.size);
    if (sort === 'oldest') result.sort((a, b) => +new Date(a.uploadedAt) - +new Date(b.uploadedAt));
    return result;
  }, [files, search, sort]);

  const totalBytes = files.reduce((total, item) => total + item.size, 0);
  const pending = queue.filter((q) => q.status === 'waiting' || q.status === 'error').length;
  const inProgress = queue.find((q) => q.status === 'uploading');
  const completed = queue.filter((q) => q.status === 'done').length;

  if (auth === 'checking') return <div className="splash"><div className="splash-brand"><span className="brand-logo"><ArrowLeftRight size={24} /></span> antarfile<span>.</span></div><div className="splash-spinner" /></div>;
  if (auth !== 'logged') return <Login onSuccess={() => setAuth('logged')} configured={configured} />;

  return <div className="app">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Brand onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} /><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Tutup menu"><X size={22} /></button></div>
      <div className="nav-heading">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Menu utama">
        <a className="nav-active" href="#dashboard" onClick={() => setMobileNav(false)}><HardDrive size={19} /> Dashboard</a>
        <a href="#my-files" onClick={() => setMobileNav(false)}><FolderOpen size={19} /> Semua file <span className="nav-count">{files.length}</span></a>
        <a href="#panduan" onClick={() => setMobileNav(false)}><Sparkles size={19} /> Cara pakai</a>
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-privacy"><div className="privacy-icon"><ShieldCheck size={18} /></div><strong>Private & protected</strong><p>Hanya yang punya password bisa mengakses ruang file ini.</p></div>
      <div className="sidebar-bottom"><div className="sidebar-user"><div className="user-avatar">AF</div><div><strong>Ruang pribadiku</strong><span>Admin workspace</span></div></div><button title="Keluar" onClick={logOut} className="btn-signout"><LogOut size={18} /></button></div>
    </aside>
    {mobileNav && <div className="mobile-backdrop" onClick={() => setMobileNav(false)} />}

    <main className="main" id="dashboard">
      <div className="main-content">
        <header className="topbar"><button className="menu-button" onClick={() => setMobileNav(true)} aria-label="Buka menu"><Menu size={24} /></button><div className="breadcrumb">Workspace <span>/</span> <strong>Dashboard</strong></div><div className="topbar-right"><span className="topbar-status"><span className="online-dot" /> Private space</span><div className="top-avatar">AF</div></div></header>

        <div className="welcome"><div><span className="eyebrow">YOUR PERSONAL FILE HUB</span><h1>File kamu, <span>di mana saja.</span> <span className="wave">✦</span></h1><p>Satu tempat untuk mengirim, menyimpan, dan mengambil file dari semua perangkatmu.</p></div><button className="btn btn-white" onClick={() => inputRef.current?.click()}><Plus size={18} /> Upload file</button></div>

        <div className="stats">
          <div className="stat-card"><div className="stat-icon stat-blue"><FolderOpen size={21} /></div><div><span>Total file</span><strong>{files.length}</strong><small>File yang tersimpan</small></div></div>
          <div className="stat-card"><div className="stat-icon stat-violet"><Cloud size={21} /></div><div><span>Total ukuran</span><strong>{sizeText(totalBytes)}</strong><small>Dipakai di penyimpanan</small></div></div>
          <div className="stat-card"><div className="stat-icon stat-green"><ShieldCheck size={21} /></div><div><span>Keamanan</span><strong>Private</strong><small>Akses dilindungi password</small></div></div>
        </div>

        <div className="workspace-grid">
          <section className="panel upload-panel" aria-label="Upload file">
            <div className="section-heading"><div><div className="heading-kicker">TRANSFER FILE</div><h2>Upload file baru</h2><p>Tarik file ke sini atau pilih dari perangkat.</p></div><div className="small-tag"><Wifi size={14} /> Direct upload</div></div>
            <input ref={inputRef} type="file" multiple hidden onChange={(e) => { enqueue(e.target.files); e.target.value = ''; }} aria-label="Pilih file" />
            <div role="button" tabIndex={0} className={`dropzone ${dragging ? 'dropzone-active' : ''}`} onClick={() => !uploading && inputRef.current?.click()} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !uploading) { e.preventDefault(); inputRef.current?.click(); } }} onDragOver={(e) => { e.preventDefault(); if (!uploading) setDragging(true); }} onDragLeave={(e) => { e.preventDefault(); setDragging(false); }} onDrop={onDrop}>
              <div className="dropzone-icon"><CloudUpload size={36} strokeWidth={1.6} /></div>
              <h3>Drag & drop file di sini</h3>
              <p>atau klik untuk memilih file</p>
              <span className="pick-file"><Plus size={16} /> Pilih file</span>
              <div className="dropzone-note">Semua format didukung • Banyak file sekaligus</div>
            </div>
            {queue.length > 0 && <div className="upload-queue"><div className="queue-top"><strong>Daftar upload <span>({queue.length})</span></strong><button onClick={() => setQueue((prev) => prev.filter((q) => q.status === 'uploading'))} disabled={uploading} className="clear-btn">Bersihkan daftar</button></div>
              <div className="queue-list">{queue.map((item) => <div className="queue-item" key={item.id}><FileBadge name={item.file.name} small /><div className="queue-body"><strong title={item.file.name}>{item.file.name}</strong><small>{sizeText(item.file.size)} <span className={`status-text status-${item.status}`}>{item.status === 'waiting' ? '· Siap upload' : item.status === 'uploading' ? `· ${item.progress}%` : item.status === 'done' ? '· Selesai' : '· Gagal'}</span></small>{item.status === 'uploading' && <div className="progress-track"><div style={{ width: `${item.progress}%` }} /></div>}{item.message && <small className="upload-error" title={item.message}>{item.message}</small>}</div>{item.status === 'done' ? <CheckCircle2 size={18} className="queue-success" /> : item.status === 'uploading' ? <span className="queue-percent">{item.progress}%</span> : <button disabled={uploading} className="queue-remove" onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))} aria-label={`Hapus ${item.file.name} dari daftar`}><X size={17} /></button>}</div>)}</div>
              <button className="btn btn-primary upload-action" onClick={uploadAll} disabled={uploading || pending === 0}>{uploading ? <><RefreshCw className="spin" size={18} /> Mengupload {inProgress ? `(${inProgress.progress}%)` : '...'}</> : <><CloudUpload size={18} /> Upload {pending} file <ArrowRight size={18} /></>}</button>
              {completed > 0 && <small className="completed-note"><Check size={15} /> {completed} file telah berhasil disimpan.</small>}
            </div>}
          </section>

          <aside className="right-column">
            <div className="how-card" id="panduan"><div className="how-card-header"><span className="how-illustration"><Laptop2 size={24} /><ArrowRight size={19} /><Smartphone size={24} /></span><span className="how-card-label">SUPER SIMPLE</span></div><h3>Pindah file jadi mudah.</h3><p>Tiga langkah, semua perangkat terhubung.</p><div className="steps"><div><span className="step-number">01</span><p><strong>Upload</strong><small>Pilih file dari perangkat pertama.</small></p></div><div><span className="step-number">02</span><p><strong>Buka website</strong><small>Login di HP atau laptop lainnya.</small></p></div><div><span className="step-number">03</span><p><strong>Download</strong><small>Ambil file kapan pun kamu mau.</small></p></div></div></div>
            <div className="tip-card"><div className="tip-icon"><Sparkles size={19} /></div><div><strong>Tips</strong><p>File besar akan diupload langsung ke cloud menggunakan sistem multipart.</p></div></div>
          </aside>
        </div>

        <section className="panel files-panel" id="my-files">
          <div className="files-top"><div><div className="heading-kicker">YOUR STORAGE</div><h2>File tersimpan <span className="files-number">{files.length}</span></h2><p>File kamu siap diakses dari perangkat mana saja.</p></div><button className="btn btn-outline btn-refresh" onClick={refreshFiles} disabled={loadingFiles}><RefreshCw className={loadingFiles ? 'spin' : ''} size={17} /> Refresh</button></div>
          <div className="file-controls"><div className="search-box"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama file..." aria-label="Cari nama file" />{search && <button onClick={() => setSearch('')} aria-label="Bersihkan pencarian"><X size={15} /></button>}</div><div className="select-wrap"><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan file"><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="name">Nama A–Z</option><option value="largest">Terbesar</option></select><ChevronDown size={16} /></div></div>
          {error && <div className="error-banner"><CircleAlert size={17} /> {error}</div>}
          {truncated && <div className="error-banner">Hanya 20.000 file pertama yang ditampilkan. Hapus beberapa file untuk melihat sisanya.</div>}
          {loadingFiles && files.length === 0 ? <div className="empty-files"><RefreshCw className="spin" size={30} /><strong>Memuat file...</strong></div> : visibleFiles.length === 0 ? <div className="empty-files"><div className="empty-icon"><FolderOpen size={31} /></div><strong>{search ? 'File tidak ditemukan' : 'Belum ada file di sini'}</strong><p>{search ? 'Coba kata kunci lain.' : 'Upload file pertama kamu, lalu ambil dari HP atau laptop lainnya.'}</p>{!search && <button className="btn btn-primary" onClick={() => inputRef.current?.click()}><Plus size={17} /> Upload pertama</button>}</div> : <div className="file-list"><div className="table-header"><span>NAMA FILE</span><span>UKURAN</span><span>TANGGAL</span><span>AKSI</span></div>{visibleFiles.map((file) => { const info = typeInfo(file.name); return <div className="file-row" key={file.pathname}><div className="file-main"><FileBadge name={file.name} /><div className="file-name"><strong title={file.name}>{file.name}</strong><small>{info.label} · File</small></div></div><div className="cell-size">{sizeText(file.size)}</div><div className="cell-date">{dateText(file.uploadedAt)}</div><div className="file-actions"><button className="download-btn" onClick={() => downloadFile(file)} disabled={downloading === file.pathname} title={`Download ${file.name}`}><ArrowDownToLine size={17} /> <span>{downloading === file.pathname ? 'Membuka...' : 'Download'}</span></button><button className="delete-btn" onClick={() => removeFile(file)} disabled={deleting === file.pathname} title={`Hapus ${file.name}`} aria-label={`Hapus ${file.name}`}><Trash2 size={17} /></button></div></div>; })}</div>}
          <div className="file-footer"><span>Menampilkan {visibleFiles.length} dari {files.length} file</span><span><LockKeyhole size={13} /> Secure storage</span></div>
        </section>
        <footer className="page-footer"><span>© {new Date().getFullYear()} Antarfile · Made for seamless transfers.</span><span><ShieldCheck size={15} /> Powered by Vercel Blob</span></footer>
      </div>
    </main>
    {toast && <div className="toast" role="status"><CheckCircle2 size={19} /> <span>{toast}</span><button onClick={() => setToast('')} aria-label="Tutup notifikasi"><X size={16} /></button></div>}
  </div>;
}
