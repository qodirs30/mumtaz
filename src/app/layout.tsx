
import React from 'react';
import './globals.css';

export const metadata = {
  title: 'KasirGue - AI ERP',
  description: 'Deterministic Core + Guardrailed AI POS System',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="bg-black text-white antialiased">
        {children}
      </body>
    </html>
  );
}
