import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#059669',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://penadigital.onrender.com'),
  title: 'PenaDigital AI | Penjana Surat Rasmi Format Malaysia',
  description: 'PenaDigital AI - Jana surat rasmi JPA, permohonan cuti, notis peletakan jawatan, rayuan saman dan aduan awam dalam Bahasa Melayu standard dalam masa kurang 30 saat.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PenaDigital AI',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
  verification: {
    google: 'UY-yrup0LOwQUeBzTR1qu4OAclY95QTdDLvBCYu0H_A',
  },
  openGraph: {
    title: 'PenaDigital AI | Penjana Surat Rasmi Format Malaysia',
    description: 'Jana surat rasmi JPA, rayuan saman, surat cuti, dan aduan awam dalam format standard Malaysia dalam 30 saat.',
    url: 'https://penadigital.onrender.com',
    siteName: 'PenaDigital AI',
    locale: 'ms_MY',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PenaDigital AI | Penjana Surat Rasmi Format Malaysia',
    description: 'Jana surat rasmi JPA, permohonan cuti, notis peletakan jawatan dan rayuan saman dalam masa 30 saat.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ms">
      <body className="min-h-screen bg-slate-50 flex flex-col font-sans">
        {children}
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      </body>
    </html>
  );
}
