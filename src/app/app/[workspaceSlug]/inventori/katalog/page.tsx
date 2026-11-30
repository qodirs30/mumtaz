
'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';

interface Item {
  id: string;
  sku: string;
  name: string;
  sell_price: number;
  cost_price: number;
}

export default function InventoriKatalogPage({ params }: { params: { workspaceSlug: string } }) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    // Fetch items from Supabase (Mock fallback if workspace table is empty)
    const { data, error } = await supabase.from('items').select('*');
    if (data && data.length > 0) {
      setItems(data);
    } else {
      // Mock data sesuai standar kasir buat preview awal
      setItems([
        { id: '1', sku: 'NASI-01', name: 'NASI GORENG SPESIAL', sell_price: 25000, cost_price: 15000 },
        { id: '2', sku: 'ES-TEH', name: 'ES TEH MANIS', sell_price: 5000, cost_price: 2000 },
        { id: '3', sku: 'AYAM-01', name: 'AYAM BAKAR MADU', sell_price: 30000, cost_price: 18000 },
      ]);
    }
    setLoading(false);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku || !name || !sellPrice) return;

    const newItem: Item = {
      id: Date.now().toString(),
      sku,
      name: name.toUpperCase(),
      sell_price: Number(sellPrice),
      cost_price: Number(costPrice) || 0,
    };

    setItems([newItem, ...items]);
    setIsModalOpen(false);
    setSku('');
    setName('');
    setSellPrice('');
    setCostPrice('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Katalog Barang & Jasa</h1>
          <p className="text-xs text-gray-500">Kelola produk yang akan muncul di kasir (POS) dan invoice.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-[#22c55e] text-black font-bold px-4 py-2 rounded-xl text-sm hover:scale-105 transition-transform"
        >
          + Tambah Barang
        </button>
      </div>

      {/* Table Katalog */}
      <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1a1a1a] text-xs text-gray-500 bg-[#141414]">
              <th className="p-4">SKU / Kode</th>
              <th className="p-4">Nama Produk</th>
              <th className="p-4 text-right">Harga Jual</th>
              <th className="p-4 text-right">Hpp (Modal)</th>
              <th className="p-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1a1a1a] text-sm">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-[#141414] transition-colors">
                <td className="p-4 font-mono text-xs text-gray-400">{item.sku}</td>
                <td className="p-4 font-bold">{item.name}</td>
                <td className="p-4 text-right text-[#22c55e]">Rp {item.sell_price.toLocaleString('id-ID')}</td>
                <td className="p-4 text-right text-gray-400">Rp {item.cost_price.toLocaleString('id-ID')}</td>
                <td className="p-4 text-center">
                  <button className="text-gray-500 hover:text-white px-2 py-1 bg-[#1a1a1a] rounded-lg text-xs">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Tambah Barang */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#111] border border-[#222] rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Tambah Produk Baru</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">SKU / Kode Barang</label>
                <input 
                  type="text" 
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="Contoh: NASI-01"
                  required
                  className="w-full bg-black border border-[#333] rounded-xl px-4 py-2 text-sm focus:border-[#22c55e] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Nama Produk</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Nasi Goreng Spesial"
                  required
                  className="w-full bg-black border border-[#333] rounded-xl px-4 py-2 text-sm focus:border-[#22c55e] outline-none uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Harga Jual (Rp)</label>
                  <input 
                    type="number" 
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="25000"
                    required
                    className="w-full bg-black border border-[#333] rounded-xl px-4 py-2 text-sm focus:border-[#22c55e] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Harga Modal / HPP (Rp)</label>
                  <input 
                    type="number" 
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="15000"
                    className="w-full bg-black border border-[#333] rounded-xl px-4 py-2 text-sm focus:border-[#22c55e] outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-3 bg-[#222] hover:bg-[#333] rounded-xl font-bold text-sm transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-3 bg-[#22c55e] text-black font-bold rounded-xl text-sm hover:scale-[1.02] transition-transform"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
