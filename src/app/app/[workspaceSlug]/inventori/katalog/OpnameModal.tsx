'use client';

import { useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import type { Item } from '@/lib/catalog';

type Props = {
  workspaceId: string;
  item: Item;
  close: () => void;
  saved: () => void;
};

export default function OpnameModal({ workspaceId, item, close, saved }: Props) {
  const currentStock = Math.round(Number(item.stock ?? 0));
  const [counted, setCounted] = useState(String(currentStock));
  const [memo, setMemo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef<string>();

  const parsed = Number(counted);
  const validCount = counted.trim() !== '' && Number.isInteger(parsed) && parsed >= 0;
  const delta = validCount ? parsed - currentStock : 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validCount || delta === 0 || !memo.trim()) return;
    setBusy(true);
    setError('');
    try {
      requestId.current ??= crypto.randomUUID();
      const { error: rpcError } = await supabase.rpc('stock_opname_v1', {
        p_workspace: workspaceId,
        p_request: requestId.current,
        p_item: item.id,
        p_counted: parsed,
        p_memo: memo.trim(),
      });
      if (rpcError && rpcError.code !== '23505') {
        throw new Error(rpcError.message);
      }
      requestId.current = undefined;
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan penyesuaian stok.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Penyesuaian stok (Stock Opname)</h2>
          <p className="text-sm text-slate-600">
            {item.name} <span className="font-mono text-xs">({item.sku})</span>
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Tutup penyesuaian stok"
          className="rounded-lg p-1.5 text-slate-600 hover:bg-pink-50 hover:text-pink-800"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-slate-700">Stok di sistem saat ini</span>
          <strong className="tabular-nums text-slate-900">{currentStock.toLocaleString('id-ID')}</strong>
        </div>
        {validCount && delta !== 0 && (
          <div className="mt-1 flex items-center justify-between">
            <span className="text-slate-700">Selisih penyesuaian</span>
            <strong className={delta > 0 ? 'tabular-nums text-emerald-700' : 'tabular-nums text-rose-700'}>
              {delta > 0 ? '+' : ''}
              {delta.toLocaleString('id-ID')}
            </strong>
          </div>
        )}
      </div>

      <fieldset disabled={busy} className="space-y-3">
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-slate-800">Stok fisik hasil hitung</span>
          <input
            type="number"
            min="0"
            step="1"
            required
            className="mumtaz-input"
            value={counted}
            onChange={(e) => setCounted(e.target.value)}
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-semibold text-slate-800">Alasan penyesuaian</span>
          <input
            type="text"
            required
            maxLength={250}
            className="mumtaz-input"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="Contoh: Barang rusak / selisih hitung rak"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={close}
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy || !validCount || delta === 0 || !memo.trim()}
            className="mumtaz-btn-primary disabled:opacity-50"
          >
            {busy ? 'Menyimpan...' : 'Simpan penyesuaian'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
