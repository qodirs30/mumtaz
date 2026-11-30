
import React from 'react';

interface ReceiptItem {
  name: string;
  qty: number;
  price: number;
  total: number;
}

interface ThermalReceiptProps {
  businessName: string;
  address?: string;
  phone?: string;
  invoiceNo: string;
  date: string;
  cashier: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  paidAmount: number;
  changeAmount: number;
}

export default function ThermalReceipt({
  businessName,
  address,
  phone,
  invoiceNo,
  date,
  cashier,
  items,
  subtotal,
  tax,
  total,
  paymentMethod,
  paidAmount,
  changeAmount
}: ThermalReceiptProps) {
  return (
    <div className="print-area font-mono text-[10px] leading-tight text-black p-4 bg-white w-[58mm] sm:w-[80mm] mx-auto shadow-sm">
      {/* Header */}
      <div className="text-center mb-4">
        <h1 className="text-sm font-bold uppercase">{businessName}</h1>
        {address && <p>{address}</p>}
        {phone && <p>Telp: {phone}</p>}
      </div>

      {/* Metadata */}
      <div className="border-b border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between">
          <span>No: {invoiceNo}</span>
        </div>
        <div className="flex justify-between">
          <span>Tgl: {date}</span>
        </div>
        <div className="flex justify-between">
          <span>Kasir: {cashier}</span>
        </div>
      </div>

      {/* Items */}
      <div className="mb-2">
        {items.map((item, idx) => (
          <div key={idx} className="mb-1">
            <div className="flex justify-between">
              <span className="flex-1">{item.name}</span>
            </div>
            <div className="flex justify-between pl-2">
              <span>{item.qty} x {item.price.toLocaleString('id-ID')}</span>
              <span>{item.total.toLocaleString('id-ID')}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="border-t border-dashed border-black pt-2 space-y-1">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{subtotal.toLocaleString('id-ID')}</span>
        </div>
        {tax > 0 && (
          <div className="flex justify-between">
            <span>Pajak</span>
            <span>{tax.toLocaleString('id-ID')}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-xs pt-1">
          <span>TOTAL</span>
          <span>{total.toLocaleString('id-ID')}</span>
        </div>
      </div>

      {/* Payment */}
      <div className="mt-2 pt-2 border-t border-black space-y-1">
        <div className="flex justify-between">
          <span className="uppercase">{paymentMethod}</span>
          <span>{paidAmount.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between">
          <span>Kembali</span>
          <span>{changeAmount.toLocaleString('id-ID')}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center mt-6 text-[8px]">
        <p>Terima Kasih</p>
        <p>Barang yang sudah dibeli tidak dapat ditukar/dikembalikan</p>
        <p className="mt-2">Dicetak {new Date().toLocaleString('id-ID')}</p>
      </div>
    </div>
  );
}
