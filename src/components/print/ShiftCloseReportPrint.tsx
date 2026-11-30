
import React from 'react';

interface ShiftCloseProps {
  businessName: string;
  cashierName: string;
  openedAt: string;
  closedAt: string;
  totalNotes: number;
  totalSales: number;
  cashSales: number;
  transferSales: number;
  unpaidSales: number;
  openingCash: number;
  expectedCash: number;
  countedCash: number;
  variance: number;
}

export default function ShiftCloseReportPrint({
  businessName,
  cashierName,
  openedAt,
  closedAt,
  totalNotes,
  totalSales,
  cashSales,
  transferSales,
  unpaidSales,
  openingCash,
  expectedCash,
  countedCash,
  variance
}: ShiftCloseProps) {
  return (
    <div className="print-area font-mono text-[10px] leading-tight text-black p-4 bg-white w-[58mm] sm:w-[80mm] mx-auto">
      {/* Header */}
      <div className="text-center mb-4">
        <h1 className="text-xs font-bold uppercase">{businessName}</h1>
        <h2 className="text-sm font-extrabold uppercase mt-1">LAPORAN TUTUP KASIR</h2>
      </div>

      {/* Metadata */}
      <div className="border-b border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between">
          <span>Kasir:</span>
          <span>{cashierName}</span>
        </div>
        <div className="flex justify-between">
          <span>Buka:</span>
          <span>{openedAt}</span>
        </div>
        <div className="flex justify-between">
          <span>Tutup:</span>
          <span>{closedAt}</span>
        </div>
      </div>

      {/* Rincian Transaksi */}
      <div className="border-b border-dashed border-black pb-2 mb-2 space-y-1">
        <div className="flex justify-between">
          <span>Jumlah nota</span>
          <span>{totalNotes}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Total penjualan</span>
          <span>Rp {totalSales.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between pl-2">
          <span>Tunai</span>
          <span>Rp {cashSales.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between pl-2">
          <span>Transfer</span>
          <span>Rp {transferSales.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between pl-2">
          <span>Bon (belum dibayar)</span>
          <span>Rp {unpaidSales.toLocaleString('id-ID')}</span>
        </div>
      </div>

      {/* Rekonsiliasi Kas */}
      <div className="border-b border-dashed border-black pb-2 mb-2 space-y-1">
        <div className="flex justify-between">
          <span>Uang awal</span>
          <span>Rp {openingCash.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Seharusnya di laci</span>
          <span>Rp {expectedCash.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between">
          <span>Uang dihitung</span>
          <span>Rp {countedCash.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Selisih</span>
          <span>
            {variance > 0 ? `Lebih Rp ${variance.toLocaleString('id-ID')}` : 
             variance < 0 ? `Kurang Rp ${Math.abs(variance).toLocaleString('id-ID')}` : 'Rp 0'}
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center mt-6 text-[8px]">
        <p>Dicetak {new Date().toLocaleString('id-ID')}</p>
      </div>
    </div>
  );
}
