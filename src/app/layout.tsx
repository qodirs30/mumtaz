
import React from 'react';
import './globals.css';
import { startupScript } from '@/lib/theme.mjs';

export const metadata = {
  metadataBase: new URL('https://mumtaz-six.vercel.app'),
  manifest: '/manifest.webmanifest',
  icons: { icon: '/brand/icon-32.png?v=2' , apple: '/brand/icon-180.png' },
  openGraph: { title: 'Mumtaz | Ruang toko', description: 'Kasir, katalog, dan laporan toko Mumtaz.', type: 'website', images: [{url: '/brand/mumtaz-share-v2.png', width: 1200, height: 630, alt: 'Logo Mumtaz'}] },
  title: { default: 'Mumtaz | Ruang toko', template: '%s | Mumtaz' },
  description: 'Ruang kerja Mumtaz untuk melihat barang, menyusun pesanan, dan mengelola pemasok.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: startupScript }} /></head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
