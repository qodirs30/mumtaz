'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2, X, Check, AlertCircle, Wallet } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

export type ExpenseEntry = {
  id: string;
  txn_date: string;
  source_type: 'expense' | 'non_operating';
  memo: string | null;
  amount: number;
};

type Props = {
  open: boolean;
  workspaceId: string;
  canManage: boolean;
  periodLabel: string;
  entries: ExpenseEntry[];
  onClose: () => void;
  onChanged: () => void;
};

const rupiah = (value: number) => 'Rp ' + Math.round(value).toLocaleString('id-ID');

export default function ExpenseModal({
  open,
  workspaceId,
  canManage,
  periodLabel,
  entries,
  onClose,
  onChanged,
}: Props) {
  const [filter, setFilter] = useState<'all' | 'expense' | 'non_operating'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editKind, setEditKind] = useState<'expense' | 'non_operating'>('expense');
  const [editMemo, setEditMemo] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      setConfirmDeleteId(null);
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(
    () => (filter === 'all' ? entries : entries.filter((e) => e.source_type === filter)),
    [entries, filter]
  );

  const totals = useMemo(() => {
    let op = 0;
    let nonOp = 0;
    for (const e of entries) {
      if (e.source_type === 'expense') op += e.amount;
      else nonOp += e.amount;
    }
    return { op, nonOp, all: op + nonOp };
  }, [entries]);

  if (!open) return null;

  function startEdit(entry: ExpenseEntry) {
    setConfirmDeleteId(null);
    setError('');
    setEditingId(entry.id);
    setEditKind(entry.source_type);
    setEditMemo(entry.memo ?? '');
    setEditAmount(String(Math.round(entry.amount)));
  }

  async function saveEdit(id: string) {
    setBusy(true);
    setError('');
    try {
      const num = Number(editAmount);
      if (!editMemo.trim() || !Number.isFinite(num) || num <= 0 || Math.trunc(num) !== num) {
        throw Error('Isi keterangan dan nominal rupiah bulat yang valid.');
      }
      const { error: rpcErr } = await supabase.rpc('expense_update_v1', {
        p_workspace: workspaceId,
        p_journal: id,
        p_kind: editKind,
        p_memo: editMemo.trim(),
        p_amount: num,
      });
      if (rpcErr) throw Error(rpcErr.message);
      setEditingId(null);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan perubahan pengeluaran.');
    } finally {
      setBusy(false);
    }
  }

  async function runDelete(id: string) {
    setBusy(true);
    setError('');
    try {
      const { error: rpcErr } = await supabase.rpc('expense_delete_v1', {
        p_workspace: workspaceId,
        p_journal: id,
      });
      if (rpcErr) throw Error(rpcErr.message);
      setConfirmDeleteId(null);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus catatan pengeluaran.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 id="expense-modal-title" className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Wallet size={19} className="text-amber-700" aria-hidden="true" />
              <span>Catatan pengeluaran</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">{periodLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup catatan pengeluaran"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-xs">
          <div>
            <p className="text-slate-500">Total</p>
            <p className="font-bold text-slate-900">{rupiah(totals.all)}</p>
          </div>
          <div>
            <p className="text-slate-500">Operasional</p>
            <p className="font-bold text-slate-800">{rupiah(totals.op)}</p>
          </div>
          <div>
            <p className="text-slate-500">Di luar operasional</p>
            <p className="font-bold text-amber-800">{rupiah(totals.nonOp)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-5 py-2.5">
          {(
            [
              ['all', `Semua (${entries.length})`],
              ['expense', 'Beban operasional'],
              ['non_operating', 'Di luar operasional'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={
                'min-h-9 rounded-xl px-3 py-1 text-xs font-semibold transition-colors ' +
                (filter === key
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50')
              }
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-900">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-600">
              Belum ada catatan pengeluaran di kategori dan periode ini. Catat pengeluaran baru lewat halaman <strong>Laporan</strong>.
            </div>
          ) : (
            filtered.map((entry) => {
              const isEditing = editingId === entry.id;
              const isDeleting = confirmDeleteId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs"
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs font-semibold text-slate-700">
                          <span>Kategori</span>
                          <select
                            className="mumtaz-input"
                            value={editKind}
                            disabled={busy}
                            onChange={(e) => setEditKind(e.target.value as 'expense' | 'non_operating')}
                          >
                            <option value="expense">Beban operasional</option>
                            <option value="non_operating">Di luar operasional / pribadi</option>
                          </select>
                        </label>
                        <label className="block space-y-1 text-xs font-semibold text-slate-700">
                          <span>Nominal (Rp)</span>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            className="mumtaz-input"
                            value={editAmount}
                            disabled={busy}
                            onChange={(e) => setEditAmount(e.target.value)}
                          />
                        </label>
                      </div>
                      <label className="block space-y-1 text-xs font-semibold text-slate-700">
                        <span>Keterangan</span>
                        <input
                          type="text"
                          maxLength={250}
                          className="mumtaz-input"
                          value={editMemo}
                          disabled={busy}
                          onChange={(e) => setEditMemo(e.target.value)}
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void saveEdit(entry.id)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          <Check size={14} aria-hidden="true" />
                          <span>{busy ? 'Menyimpan...' : 'Simpan'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setEditingId(null)}
                          className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-slate-500">{entry.txn_date}</span>
                          <span
                            className={
                              entry.source_type === 'non_operating'
                                ? 'rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900'
                                : 'rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-900'
                            }
                          >
                            {entry.source_type === 'non_operating' ? 'Di luar operasional' : 'Operasional'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 break-words">
                          {entry.memo || 'Tanpa keterangan'}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <span className="text-sm font-bold text-slate-900 whitespace-nowrap">
                          {rupiah(entry.amount)}
                        </span>
                        {canManage && !isDeleting && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(entry)}
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil size={12} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(entry.id);
                              }}
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 size={12} aria-hidden="true" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        )}
                        {canManage && isDeleting && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void runDelete(entry.id)}
                              className="min-h-8 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {busy ? 'Menghapus...' : 'Ya, hapus'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-8 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Batal
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
