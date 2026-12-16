'use client';

import { useState, type FormEvent } from 'react';
import { MessagesSquare, Send, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import type { DashboardStats } from '@/lib/analytics/dashboard';

type Turn = { role: 'user' | 'model'; text: string };

const rupiah = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

function buildContextSummary(stats: DashboardStats, rangeLabel: string, lowStockNames: string[]): string {
  const top = stats.topProducts.slice(0, 5).map((p) => `${p.name} (${p.qtySold} unit)`).join(', ') || 'belum ada';
  const slow = stats.slowProducts.slice(0, 5).map((p) => `${p.name} (${p.qtySold} unit, stok ${p.stock ?? '-'})`).join(', ') || 'belum ada';
  const low = lowStockNames.slice(0, 6).join(', ') || 'aman';
  return [
    `Data Dashboard (${rangeLabel}):`,
    `- Omzet: ${rupiah(stats.omzet)}, HPP: ${rupiah(stats.hpp)}, Laba kotor: ${rupiah(stats.grossProfit)} (margin ${stats.marginLabel})`,
    `- Jumlah transaksi: ${stats.txnCount}, Rata-rata belanja: ${rupiah(stats.avgTicket)}`,
    `- Hari paling ramai: ${stats.busiestWeekday?.label ?? '-'} (${stats.busiestWeekday ? rupiah(stats.busiestWeekday.omzet) : '-'})`,
    `- Hari paling sepi: ${stats.quietestWeekday?.label ?? '-'} (${stats.quietestWeekday ? rupiah(stats.quietestWeekday.omzet) : '-'})`,
    `- Produk terlaris: ${top}`,
    `- Produk kurang laku: ${slow}`,
    `- Stok menipis (<=5): ${low}`,
  ].join('\n');
}

const PROMPTS = [
  'Analisa performa toko periode ini dan kasih 3 saran konkret.',
  'Gimana strategi biar hari sepi tetap ada omzet?',
  'Lihat produk kurang laku & stok menipis, apa langkah terbaik?',
];

export default function DashboardAIConsult({
  workspaceSlug,
  stats,
  rangeLabel,
  lowStockNames,
}: {
  workspaceSlug: string;
  stats: DashboardStats;
  rangeLabel: string;
  lowStockNames: string[];
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function ask(question: string) {
    const clean = question.trim();
    if (!clean || busy) return;
    setError('');
    setBusy(true);
    const nextTurns: Turn[] = [...turns, { role: 'user', text: clean }];
    setTurns(nextTurns);
    setInput('');

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('Sesi login tidak ditemukan. Muat ulang halaman.');

      const context = buildContextSummary(stats, rangeLabel, lowStockNames);
      const payloadMessages = nextTurns.map((t, idx) =>
        idx === 0 && t.role === 'user'
          ? { role: 'user' as const, text: `${context}\n\nPertanyaan pemilik toko:\n${t.text}` }
          : t
      );

      const res = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'chat',
          workspaceSlug,
          messages: payloadMessages.slice(-12),
        }),
      });
      const json = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !json.reply) {
        throw new Error(json.error || 'qodirs belum bisa merespons sekarang.');
      }
      setTurns([...nextTurns, { role: 'model', text: json.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghubungi Tim AI.');
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(input);
  }

  return (
    <section className="mumtaz-card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-900">
            <MessagesSquare size={18} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Analisa &amp; Konsultasi AI (qodirs)</h2>
            <p className="text-xs text-slate-600">
              AI membaca angka dashboard {rangeLabel} untuk memberi masukan dan strategi toko.
            </p>
          </div>
        </div>
        {turns.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setTurns([]);
              setError('');
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Mulai ulang
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={busy}
            onClick={() => void ask(prompt)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-sky-50 px-3 py-2 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-white disabled:opacity-50"
          >
            <Sparkles size={13} className="shrink-0" aria-hidden="true" />
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      {turns.length > 0 && (
        <div className="max-h-96 space-y-2.5 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          {turns.map((turn, idx) => (
            <div
              key={idx}
              className={
                turn.role === 'user'
                  ? 'ml-auto max-w-[85%] rounded-2xl bg-slate-900 px-3.5 py-2.5 text-xs leading-relaxed text-white'
                  : 'mr-auto max-w-[92%] whitespace-pre-wrap rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800'
              }
            >
              {turn.text}
            </div>
          ))}
          {busy && (
            <p role="status" className="text-xs font-medium text-slate-500">
              qodirs sedang menganalisa data dashboard...
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tanya analisa omzet, promo, atau stok ke qodirs..."
          className="mumtaz-input flex-1"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="mumtaz-btn-primary shrink-0 px-4"
        >
          <Send size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Kirim</span>
        </button>
      </form>
    </section>
  );
}
