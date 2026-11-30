
'use client';

import React, { useState } from 'react';
import { parseUserInput } from '@/lib/ai/parser';

interface AIChatBoxProps {
  workspaceSlug: string;
}

export default function AIChatBox({ workspaceSlug }: AIChatBoxProps) {
  const [input, setInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [draft, setDraft] = useState<any>(null);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    setIsParsing(true);
    try {
      const result = await parseUserInput(input);
      setDraft(result);
      setInput('');
    } catch (error) {
      alert('AI gagal memproses input. Coba lagi cuy!');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="sticky bottom-8 w-full max-w-4xl mx-auto">
      {/* Approval Card (Jika ada draft dari AI) */}
      {draft && (
        <div className="mb-4 bg-[#1a1a1a] border-2 border-[#22c55e] rounded-2xl p-6 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="bg-[#22c55e] text-black text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest">Draft Transaksi</span>
              <h3 className="text-lg font-bold mt-2">Konfirmasi {draft.action_type.replace('_', ' ')}</h3>
            </div>
            <button onClick={() => setDraft(null)} className="text-gray-500 hover:text-white">✕</button>
          </div>
          
          <div className="bg-black/40 rounded-xl p-4 mb-6 border border-[#333] font-mono text-xs">
            <pre className="whitespace-pre-wrap">{JSON.stringify(draft.payload, null, 2)}</pre>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={() => setDraft(null)}
              className="flex-1 px-4 py-3 bg-[#222] hover:bg-[#333] rounded-xl font-bold transition-colors"
            >
              Abaikan
            </button>
            <button 
              className="flex-[2] px-4 py-3 bg-[#22c55e] text-black font-bold rounded-xl hover:scale-[1.02] transition-transform active:scale-95"
            >
              Setujui & Catat Sekarang
            </button>
          </div>
        </div>
      )}

      {/* Main Composer */}
      <div className="bg-[#111] border border-[#222] rounded-2xl p-4 shadow-2xl">
        <div className="text-xs text-gray-500 mb-3 flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1">
          <span>💡</span>
          <span>Bingung letak menu? Tanya saja:</span>
          <button className="bg-[#222] px-3 py-1 rounded-full hover:bg-[#2a2a2a] transition-colors">Di mana menu stok opname?</button>
          <button className="bg-[#222] px-3 py-1 rounded-full hover:bg-[#2a2a2a] transition-colors">Cara membuat invoice?</button>
        </div>
        
        <div className="flex items-end gap-3">
          <div className="flex-1 min-h-[50px] bg-black/40 rounded-xl p-3 border border-[#333] focus-within:border-[#22c55e] transition-colors">
            <textarea 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={isParsing ? "Tim AI sedang berpikir..." : "Minta Tim AI... contoh: jual 2 nasi goreng @25rb, bayar QRIS"}
              className="w-full bg-transparent border-none focus:ring-0 text-sm resize-none h-auto min-h-[24px] disabled:opacity-50"
              rows={1}
              disabled={isParsing}
            />
            <div className="flex items-center gap-4 mt-2">
              <button className="text-gray-500 hover:text-white text-lg">📎</button>
              <button className="text-gray-500 hover:text-white text-lg">🎤</button>
            </div>
          </div>
          <button 
            onClick={handleSend}
            disabled={isParsing || !input.trim()}
            className="w-12 h-12 bg-[#22c55e] disabled:bg-gray-800 disabled:text-gray-600 rounded-full flex items-center justify-center text-black font-bold text-xl hover:scale-105 transition-all active:scale-95"
          >
            {isParsing ? '...' : '↑'}
          </button>
        </div>
        
        <div className="text-[10px] text-center text-gray-600 mt-4 space-y-0.5">
          <p>Tidak ada yang dicatat sebelum Anda menekan Setujui. Shift+Enter untuk baris baru.</p>
          <p>AI dapat membuat kesalahan, periksa sebelum melakukan keputusan!</p>
        </div>
      </div>
    </div>
  );
}
