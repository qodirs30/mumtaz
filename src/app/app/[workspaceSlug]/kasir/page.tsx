
'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';

interface Item {
  id: string;
  sku: string;
  name: string;
  sell_price: number;
}

interface CartItem extends Item {
  qty: number;
}

export default function POSPage({ params }: { params: { workspaceSlug: string } }) {
  const [items, setItems] = useState<Item[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    const { data } = await supabase.from('items').select('*');
    if (data && data.length > 0) {
      setItems(data);
    } else {
      // Mock data if empty
      setItems([
        { id: '1', sku: 'NASI-01', name: 'NASI GORENG SPESIAL', sell_price: 25000 },
        { id: '2', sku: 'ES-TEH', name: 'ES TEH MANIS', sell_price: 5000 },
        { id: '3', sku: 'AYAM-01', name: 'AYAM BAKAR MADU', sell_price: 30000 },
        { id: '4', sku: 'TEH-01', name: 'TEH TAWAR', sell_price: 3000 },
        { id: '5', sku: 'JUS-01', name: 'JUS ALPUKAT', sell_price: 15000 },
      ]);
    }
    setLoading(false);
  };

  const addToCart = (item: Item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const updateQty = (id: string, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.id === id) {
        const newQty = Math.max(1, i.qty + delta);
        return { ...i, qty: newQty };
      }
      return i;
    }));
  };

  const total = cart.reduce((sum, item) => sum + (item.sell_price * item.qty), 0);

  const filteredItems = items.filter(i => 
    i.name.toLowerCase().includes(search.toLowerCase()) || 
    i.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-screen bg-[#050505] text-white overflow-hidden">
      {/* Header Bar POS */}
      <header className="h-14 border-b border-[#1a1a1a] flex items-center justify-between px-4 bg-black">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{params.workspaceSlug}</span>
          <span className="text-sm font-medium">Kasir W1 · qodir Anjay</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 px-2 py-1 bg-[#22c55e]/10 rounded-full">
            <span className="w-1.5 h-1.5 bg-[#22c55e] rounded-full"></span>
            <span className="text-[10px] font-bold text-[#22c55e] uppercase">Online</span>
          </div>
          <button className="text-xl text-gray-500 hover:text-white">⋮</button>
        </div>
      </header>

      {/* Status Bar Shift */}
      <div className="h-10 px-4 flex items-center justify-between bg-[#0a0a0a] border-b border-[#1a1a1a]">
        <div className="flex items-center gap-2 text-[11px] text-gray-400">
          <span className="text-[#22c55e]">🔓</span>
          <span>Kasir dibuka 21 Nov 2026 09:13</span>
        </div>
        <button className="text-[11px] font-bold text-[#22c55e] hover:underline">Tutup kasir</button>
      </div>

      {/* Main POS Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Catalog */}
        <div className="flex-1 flex flex-col border-r border-[#1a1a1a]">
          <div className="p-4 border-b border-[#1a1a1a] flex gap-2">
            <div className="flex-1 relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">🔍</span>
              <input 
                type="text" 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari barang, barcode, SKU"
                className="w-full bg-[#111] border border-[#222] rounded-lg py-2 pl-9 pr-20 text-sm focus:border-[#22c55e] outline-none transition-colors"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <button className="text-gray-500 hover:text-white">🔳</button>
                <button className="text-gray-500 hover:text-white">💬</button>
              </div>
            </div>
            <button className="w-10 h-10 bg-[#111] border border-[#222] rounded-lg flex items-center justify-center text-gray-500 hover:text-white transition-colors">
              🕒
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredItems.map(item => (
              <button 
                key={item.id}
                onClick={() => addToCart(item)}
                className="bg-[#0f0f0f] border border-[#1a1a1a] p-4 rounded-2xl hover:border-[#22c55e]/50 text-left transition-all active:scale-95 group"
              >
                <div className="text-xs text-gray-500 mb-1 font-mono">{item.sku}</div>
                <div className="font-bold text-sm mb-2 group-hover:text-[#22c55e]">{item.name}</div>
                <div className="text-[#22c55e] font-bold">Rp {item.sell_price.toLocaleString('id-ID')}</div>
              </button>
            ))}
            {filteredItems.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center py-20 opacity-40">
                <div className="w-16 h-16 bg-[#1a1a1a] rounded-full flex items-center justify-center text-2xl mb-4">📦</div>
                <h3 className="font-bold">Barang tidak ditemukan</h3>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Cart */}
        <div className="w-[400px] flex flex-col bg-black">
          <header className="p-4 border-b border-[#1a1a1a] flex items-center justify-between">
            <h2 className="font-bold flex items-center gap-2">
              Pesanan <span className="bg-[#22c55e] text-black text-[10px] px-1.5 py-0.5 rounded-full">{cart.length}</span>
            </h2>
            <button onClick={() => setCart([])} className="text-[10px] uppercase tracking-wider text-gray-500 hover:text-red-500 font-bold">Kosongkan</button>
          </header>

          <div className="flex-1 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 opacity-40 text-center">
                <div className="w-20 h-20 bg-[#1a1a1a] rounded-full flex items-center justify-center text-3xl mb-4 border border-[#22c55e]/20">
                  🛒
                </div>
                <h3 className="text-lg font-bold mb-1">Belum ada pesanan</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Ketuk barang untuk menambah.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#1a1a1a]">
                {cart.map(item => (
                  <div key={item.id} className="p-4 flex flex-col gap-2 group">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="text-sm font-bold">{item.name}</div>
                        <div className="text-xs text-gray-500">Rp {item.sell_price.toLocaleString('id-ID')}</div>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="text-gray-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">✕</button>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3 bg-[#111] border border-[#222] rounded-lg p-1">
                        <button onClick={() => updateQty(item.id, -1)} className="w-7 h-7 flex items-center justify-center hover:bg-[#222] rounded-md transition-colors">-</button>
                        <span className="text-sm font-bold w-6 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1)} className="w-7 h-7 flex items-center justify-center hover:bg-[#222] rounded-md transition-colors">+</button>
                      </div>
                      <div className="text-sm font-bold">Rp {(item.sell_price * item.qty).toLocaleString('id-ID')}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Footer */}
          <footer className="p-4 border-t border-[#1a1a1a] space-y-3 bg-[#050505]">
            <div className="flex justify-between text-sm font-medium mb-2">
              <span className="text-gray-400">Total</span>
              <span className="text-xl font-bold text-[#22c55e]">Rp {total.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex gap-2">
              <button disabled={cart.length === 0} className="flex-1 bg-[#111] text-gray-400 disabled:text-gray-700 font-bold py-3 rounded-xl border border-[#222] flex items-center justify-center gap-2 hover:bg-[#1a1a1a] transition-colors">
                <span>🔖</span> Simpan
              </button>
              <button 
                disabled={cart.length === 0}
                className="flex-[2] bg-[#22c55e] text-black disabled:bg-[#22c55e]/20 disabled:text-[#22c55e]/40 font-bold py-3 rounded-xl flex items-center justify-center hover:scale-[1.02] active:scale-95 transition-all"
              >
                Bayar Rp {total.toLocaleString('id-ID')}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

