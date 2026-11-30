import './globals.css';

export const metadata = {
  title: 'Antarfile — Transfer File Antar Device',
  description: 'Upload di satu device, download di mana saja. File tersimpan aman di Vercel Blob.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return <html lang="id"><body>{children}</body></html>;
}
