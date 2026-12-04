
import React from 'react';
import './globals.css';

export const metadata = {
  title: { default: 'Mumtaz | Ruang toko', template: '%s | Mumtaz' },
  description: 'Ruang kerja Mumtaz untuk melihat barang, menyusun pesanan, dan mengelola pemasok.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
