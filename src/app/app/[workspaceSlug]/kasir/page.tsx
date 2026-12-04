'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Banknote, Minus, Plus, Printer, QrCode, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { scopeFor, type Scope } from '@/lib/catalog';

type Product = {
  id: string;
  sku: string;
  name: string;
  sell_price: number;
  stock: number | null;
  barcode: string | null;
  tax_rate: number | null;
  kind: string | null;
  track_stock: boolean | null;
};

type Line = { product: Product; qty: number };
type Store = { name: string; address: string; paper_mm: number; qris_path: string | null };
type Paid = { lines: Line[]; total: number; method: 'cash' | 'qrish'; at: string; received: number };

const rupiah = (value: number) => 'Rp ' + Math.round(value).toLocaleString('id-ID');

const accountsQuery = 'id,category,is_cash_bank,is_active';
type Account = { id: string; category: string | null; is_cash_bank: boolean | null };

function explain(message: string) {
  if (/Insufficient or invalid stock/i.test(message)) return 'Stok salah satu barang tidak cukup. Muat ulang daftar barang.';
  if (/stale price|total mismatch/i.test(message)) return 'Harga barang berubah. Muat ulang katalog lalu ulangi.';
  if (/Invalid checkout accounts/i.test(message)) return 'Akun COA belum lengkap. Jalankan SQL 10_coa_seed.sql di Supabase.';
  if (/Checkout not permitted|identity mismatch/i.test(message)) return 'Akun ini tidak punya izin melakukan pembayaran.';
  if (/duplicate cart line/i.test(message)) return 'Ada barang ganda di keranjang. Kosongkan lalu susun ulang.';
  return 'Pembayaran gagal: ' + message;
}

export default function KasirPage({ params }: { params: { workspaceSlug: string } }) {
  const [scope, setScope] = useState<Scope | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [store, setStore] = useState<Store | null>(null);
  const [qris, setQris] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Line[]>([]);
  const [method, setMethod] = useState<'cash' | 'qrish'>('cash');
  const [cash, setCash] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [paid, setPaid] = useState<Paid | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await scopeFor(params.workspaceSlug);
      setScope(next);
      const [items, profile] = await Promise.all([
        supabase
          .from('catalog_rows')
          .select('id,sku,name,sell_price,stock,barcode,tax_rate,kind,track_stock')
          .eq('workspace_id', next.id)
          .order('name')
          .limit(500),
        supabase
          .from('store_profiles')
          .select('name,address,paper_mm,qris_path')
          .eq('workspace_id', next.id)
          .maybeSingle<Store>(),
      ]);
      if (items.error) throw Error('Katalog tidak dapat dimuat.');
      setProducts((items.data ?? []) as Product[]);
      const data = profile.data ?? null;
      setStore(data);
      if (data?.qris_path) {
        const signed = await supabase.storage.from('store-profile').createSignedUrl(data.qris_path, 3600);
        setQris(signed.data?.signedUrl ?? '');
      } else {
        setQris('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kasir tidak dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [params.workspaceSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const canSell = scope ? ['owner', 'admin', 'cashier'].includes(scope.role) : false;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode ?? '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const total = cart.reduce((sum, line) => sum + Math.round(line.product.sell_price) * line.qty, 0);
  const received = Math.round(Number(cash.replace(/[^0-9]/g, '')) || 0);
  const change = received - total;

  function stockOf(p: Product) {
    return p.track_stock === false ? Infinity : Number(p.stock ?? 0);
  }

  function add(product: Product) {
    if (!canSell) return;
    const available = stockOf(product);
    if (available <= 0) return;
    setPaid(null);
    setPayError('');
    setCart((old) => {
      const found = old.find((line) => line.product.id === product.id);
      if (found) {
        if (found.qty + 1 > available) return old;
        return old.map((line) =>
          line.product.id === product.id ? { ...line, qty: line.qty + 1 } : line
        );
      }
      return [...old, { product, qty: 1 }];
    });
  }

  function step(id: string, delta: number) {
    setCart((old) =>
      old
        .map((line) => {
          if (line.product.id !== id) return line;
          const max = stockOf(line.product);
          return { ...line, qty: Math.min(Math.max(line.qty + delta, 0), Math.max(max, 0)) };
        })
        .filter((line) => line.qty > 0)
    );
  }

  async function pay() {
    if (!scope || cart.length === 0 || paying) return;
    if (method === 'qrish' && !qris) {
      setPayError('QRIS belum diunggah. Buka Profil lalu unggah gambar QRIS statis.');
      return;
    }
    if (method === 'cash' && received < total) {
      setPayError('Uang diterima kurang dari total belanja.');
      return;
    }
    setPaying(true);
    setPayError('');
    try {
      const session = await supabase.auth.getUser();
      const cashier = session.data.user?.id;
      if (!cashier) throw Error('Sesi berakhir. Masuk kembali.');
      const lookup = await supabase
        .from('coa_accounts')
        .select(accountsQuery)
        .eq('workspace_id', scope.id)
        .eq('is_active', true);
      if (lookup.error) throw Error('Akun COA tidak dapat dibaca.');
      const accounts = (lookup.data ?? []) as Account[];
      const cashAccount = accounts.find((a) => a.category === 'asset' && a.is_cash_bank);
      const revenue = accounts.find((a) => a.category === 'revenue');
      const inventory = accounts.find((a) => a.category === 'asset' && !a.is_cash_bank);
      const cogs = accounts.find((a) => a.category === 'expense');
      if (!cashAccount || !revenue || !inventory || !cogs) {
        throw Error('Invalid checkout accounts');
      }
      const result = await supabase.rpc('pos_checkout_atomic', {
        p_workspace_id: scope.id,
        p_cashier_id: cashier,
        p_items: cart.map((line) => ({
          item_id: line.product.id,
          qty: line.qty,
          unit_price: line.product.sell_price,
        })),
        p_payment_method: method,
        p_total_amount: total,
        p_cash_account_id: cashAccount.id,
        p_revenue_account_id: revenue.id,
        p_inventory_account_id: inventory.id,
        p_cogs_account_id: cogs.id,
      });
      if (result.error) throw Error(result.error.message || 'Pembayaran ditolak.');
      setPaid({
        lines: cart,
        total,
        method,
        received: method === 'cash' ? received : total,
        at: new Date().toLocaleString('id-ID'),
      });
      setCart([]);
      setCash('');
      void load();
    } catch (e) {
      setPayError(e instanceof Error ? explain(e.message) : 'Pembayaran gagal.');
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <p role="status" className="mumtaz-card p-8 text-center text-sm font-medium text-slate-700">
        Memuat katalog dan profil toko...
      </p>
    );
  }

  if (error) {
    return (
      <div role="alert" className="mumtaz-card space-y-3 border-pink-300 bg-pink-50 p-6 text-sm text-pink-900">
        <p className="flex items-center gap-2 font-semibold">
          <AlertCircle size={18} aria-hidden="true" />
          {error}
        </p>
        <button type="button" onClick={() => void load()} className="font-bold underline">
          Coba lagi
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-sky-800">Kasir / {params.workspaceSlug}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Kasir</h1>
        </div>
        {!canSell && (
          <p className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2 text-sm font-semibold text-pink-900">
            Peran akun ini hanya bisa melihat katalog.
          </p>
        )}
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <section className="space-y-4">
          <div className="mumtaz-card p-3">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                className="mumtaz-input pl-10"
                aria-label="Cari atau pindai barang"
                placeholder="Cari nama, SKU, atau pindai barcode"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  const q = search.trim().toLowerCase();
                  const hit = products.find((p) => (p.barcode ?? '').toLowerCase() === q && q !== '');
                  if (hit) {
                    add(hit);
                    setSearch('');
                  }
                }}
              />
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="mumtaz-card space-y-2 p-10 text-center">
              <ShoppingCart size={30} className="mx-auto text-sky-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                {products.length === 0 ? 'Katalog masih kosong' : 'Barang tidak ditemukan'}
              </h2>
              <p className="text-sm text-slate-700">
                {products.length === 0
                  ? 'Tambah barang di menu Katalog sebelum berjualan.'
                  : 'Coba kata kunci lain.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((product) => {
                const available = stockOf(product);
                const habis = available <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => add(product)}
                    disabled={!canSell || habis}
                    className="mumtaz-card flex min-h-[92px] flex-col justify-between gap-2 p-3.5 text-left transition-colors hover:border-pink-300 hover:bg-pink-50/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="text-sm font-bold leading-snug text-slate-900">{product.name}</span>
                    <span className="flex items-center justify-between gap-2 text-xs text-slate-600">
                      <span className="font-mono">{product.sku}</span>
                      <span>{habis ? 'Stok habis' : 'Stok ' + available.toLocaleString('id-ID')}</span>
                    </span>
                    <span className="text-base font-bold text-pink-800">{rupiah(product.sell_price)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="mumtaz-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                Pesanan
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-900">
                  {cart.reduce((n, line) => n + line.qty, 0)}
                </span>
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-bold text-pink-800 underline hover:text-pink-900"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-600">
                Ketuk barang untuk menambah pesanan.
              </p>
            ) : (
              <ul className="divide-y divide-sky-100">
                {cart.map((line) => (
                  <li key={line.product.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{line.product.name}</p>
                      <p className="text-xs text-slate-600">{rupiah(line.product.sell_price)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => step(line.product.id, -1)}
                        aria-label={'Kurangi ' + line.product.name}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-200 bg-white text-slate-700 hover:bg-sky-50"
                      >
                        <Minus size={14} aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-slate-900">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => step(line.product.id, 1)}
                        aria-label={'Tambah ' + line.product.name}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-200 bg-white text-slate-700 hover:bg-sky-50"
                      >
                        <Plus size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => step(line.product.id, -line.qty)}
                        aria-label={'Hapus ' + line.product.name}
                        className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg border border-pink-200 bg-white text-pink-800 hover:bg-pink-50"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 space-y-3 border-t border-sky-100 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">Total</span>
                <span className="text-xl font-bold text-slate-900">{rupiah(total)}</span>
              </div>

              <fieldset className="space-y-2">
                <legend className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Pembayaran
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={method === 'cash'}
                    onClick={() => setMethod('cash')}
                    className={
                      'flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold ' +
                      (method === 'cash'
                        ? 'border-sky-500 bg-sky-50 text-sky-900'
                        : 'border-sky-200 bg-white text-slate-700 hover:bg-sky-50')
                    }
                  >
                    <Banknote size={16} aria-hidden="true" />
                    Tunai
                  </button>
                  <button
                    type="button"
                    aria-pressed={method === 'qrish'}
                    onClick={() => setMethod('qrish')}
                    className={
                      'flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold ' +
                      (method === 'qrish'
                        ? 'border-pink-500 bg-pink-50 text-pink-900'
                        : 'border-sky-200 bg-white text-slate-700 hover:bg-pink-50')
                    }
                  >
                    <QrCode size={16} aria-hidden="true" />
                    QRIS
                  </button>
                </div>

                {method === 'cash' ? (
                  <label className="block text-sm font-semibold text-slate-800">
                    Uang diterima
                    <input
                      className="mumtaz-input mt-1"
                      inputMode="numeric"
                      placeholder="0"
                      value={cash}
                      onChange={(e) => setCash(e.target.value)}
                    />
                  </label>
                ) : qris ? (
                  <div className="rounded-xl border border-pink-200 bg-pink-50/60 p-3 text-center">
                    <img
                      src={qris}
                      alt="QRIS toko"
                      className="mx-auto max-h-56 w-auto rounded-lg bg-white p-2"
                    />
                    <p className="mt-2 text-xs font-medium text-slate-700">
                      Pindai QRIS, pastikan pembayaran masuk, lalu tekan Bayar.
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-2 text-xs font-medium text-pink-900">
                    QRIS belum diunggah. Buka Profil untuk menambah gambar QRIS statis.
                  </p>
                )}

                {method === 'cash' && received > 0 && (
                  <p className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">Kembalian</span>
                    <span className={change < 0 ? 'font-bold text-pink-800' : 'font-bold text-sky-900'}>
                      {change < 0 ? 'Kurang ' + rupiah(-change) : rupiah(change)}
                    </span>
                  </p>
                )}
              </fieldset>

              {payError && (
                <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-2 text-sm font-medium text-pink-900">
                  {payError}
                </p>
              )}

              <button
                type="button"
                onClick={pay}
                disabled={cart.length === 0 || paying || !canSell}
                className="mumtaz-btn-pink w-full py-3 text-base"
              >
                {paying ? 'Memproses...' : 'Bayar ' + rupiah(total)}
              </button>
            </div>
          </div>

          {paid && (
            <div className="mumtaz-card space-y-3 p-4">
              <h2 className="text-base font-bold text-slate-900">Pembayaran berhasil</h2>
              <div className="print-area rounded-xl border border-sky-200 bg-white p-4 text-slate-900">
                <p className="text-center text-sm font-bold">{store?.name || 'Toko'}</p>
                {store?.address && <p className="text-center text-xs">{store.address}</p>}
                <p className="mt-2 text-center text-xs">{paid.at}</p>
                <hr className="my-2 border-dashed border-slate-400" />
                <ul className="space-y-1 text-xs">
                  {paid.lines.map((line) => (
                    <li key={line.product.id} className="flex justify-between gap-2">
                      <span>
                        {line.qty} x {line.product.name}
                      </span>
                      <span>{rupiah(line.product.sell_price * line.qty)}</span>
                    </li>
                  ))}
                </ul>
                <hr className="my-2 border-dashed border-slate-400" />
                <p className="flex justify-between text-sm font-bold">
                  <span>Total</span>
                  <span>{rupiah(paid.total)}</span>
                </p>
                <p className="flex justify-between text-xs">
                  <span>{paid.method === 'cash' ? 'Tunai' : 'QRIS'}</span>
                  <span>{rupiah(paid.received)}</span>
                </p>
                {paid.method === 'cash' && (
                  <p className="flex justify-between text-xs">
                    <span>Kembali</span>
                    <span>{rupiah(paid.received - paid.total)}</span>
                  </p>
                )}
                <p className="mt-2 text-center text-xs">Terima kasih sudah berbelanja</p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="mumtaz-btn-primary w-full"
              >
                <Printer size={16} aria-hidden="true" />
                <span>Cetak struk</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
