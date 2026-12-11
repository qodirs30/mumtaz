'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Camera,
  CameraOff,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { cartSubtotal, quoteDiscount } from '@/lib/accounting/discount';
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
type Paid = { lines: Line[]; subtotal: number; discount: number; total: number; method: 'cash' | 'qrish'; at: string; received: number };
type Shift = {
  id: string;
  shift_code: string;
  cashier_name: string;
  opened_at: string;
  opening_cash: number;
  status: string;
};
type Account = { id: string; category: string | null; is_cash_bank: boolean | null };

const rupiah = (value: number) => 'Rp ' + value.toLocaleString('id-ID');
const digits = (value: string) => Math.round(Number(value.replace(/[^0-9]/g, '')) || 0);

function explain(message: string) {
  if (/Insufficient or invalid stock/i.test(message)) return 'Stok salah satu barang tidak cukup. Muat ulang daftar barang.';
  if (/stale price|total mismatch/i.test(message)) return 'Harga barang berubah. Muat ulang katalog lalu ulangi.';
  if (/Invalid checkout accounts/i.test(message)) return 'Akun COA belum lengkap. Jalankan sql 10_coa_seed.sql di Supabase.';
  if (/Checkout not permitted|identity mismatch/i.test(message)) return 'Akun ini tidak punya izin melakukan pembayaran.';
  if (/duplicate cart line/i.test(message)) return 'Ada barang ganda di keranjang. Kosongkan lalu susun ulang.';
  if (/Could not find the function.*pos_checkout_atomic|p_discount/i.test(message)) {
    return 'Fitur diskon butuh migrasi 12_pos_discount.sql di Supabase.';
  }
  return 'Pembayaran gagal: ' + message;
}

async function catalogItems(workspaceId: string): Promise<{ data: Product[] | null; error: { message: string } | null }> {
  const filtered = await supabase
    .from('catalog_rows')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('is_active', true)
    .eq('show_in_pos', true)
    .order('name')
    .limit(500);
  if (!filtered.error) return { data: (filtered.data ?? []) as Product[], error: null };
  if (!/is_active|show_in_pos|does not exist/i.test(filtered.error.message)) return { data: null, error: filtered.error };
  const plain = await supabase
    .from('catalog_rows')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('name')
    .limit(500);
  return { data: (plain.data ?? []) as Product[], error: plain.error };
}

type Detector = new () => { detect(video: HTMLVideoElement): Promise<{ rawValue: string }[]> };

function Scanner({ onClose, onDetect }: { onClose: () => void; onDetect: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const detect = useRef(onDetect);
  detect.current = onDetect;
  const [message, setMessage] = useState('Mengaktifkan kamera...');

  useEffect(() => {
    let closed = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    async function start() {
      try {
        const Reader = (window as Window & { BarcodeDetector?: Detector }).BarcodeDetector;
        if (!Reader || !navigator.mediaDevices?.getUserMedia) throw Error();
        const reader = new Reader();
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (closed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const element = video.current;
        if (!element) return;
        element.srcObject = stream;
        await element.play();
        setMessage('Arahkan kamera ke barcode.');
        const frame = async () => {
          if (closed) return;
          try {
            const hits = await reader.detect(element);
            if (closed) return;
            if (hits[0]?.rawValue) {
              detect.current(hits[0].rawValue);
              return;
            }
            timer = setTimeout(frame, 250);
          } catch {
            setMessage('Barcode tidak terbaca. Coba dekatkan kamera.');
            timer = setTimeout(frame, 600);
          }
        };
        await frame();
      } catch {
        setMessage('Kamera tidak tersedia di browser ini. Ketik barcode di kolom cari.');
      }
    }
    void start();
    return () => {
      closed = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-sky-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Pindai barcode</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-pink-50 hover:text-pink-800"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <video ref={video} muted playsInline className="w-full rounded-xl border border-sky-200 bg-slate-900" />
        <p role="status" className="mt-2 text-xs font-medium text-slate-700">
          {message}
        </p>
      </div>
    </div>
  );
}

export default function KasirPage({ params }: { params: { workspaceSlug: string } }) {
  const [scope, setScope] = useState<Scope | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [store, setStore] = useState<Store | null>(null);
  const [qris, setQris] = useState('');
  const [shift, setShift] = useState<Shift | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Line[]>([]);
  const [method, setMethod] = useState<'cash' | 'qrish'>('cash');
  const [discountText, setDiscountText] = useState('');
  useEffect(() => { if (!cart.length) setDiscountText(''); }, [cart.length]);
  const [cash, setCash] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [paid, setPaid] = useState<Paid | null>(null);
  const [scanning, setScanning] = useState(false);

  const [openingCash, setOpeningCash] = useState('');
  const [shiftBusy, setShiftBusy] = useState(false);
  const [shiftError, setShiftError] = useState('');
  const [closing, setClosing] = useState(false);
  const [countedCash, setCountedCash] = useState('');
  const [closed, setClosed] = useState<{ expected: number; counted: number; variance: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await scopeFor(params.workspaceSlug);
      setScope(next);
      const [items, profile, accountList, openShift, session] = await Promise.all([
        catalogItems(next.id),
        supabase.from('store_profiles').select('name,address,paper_mm,qris_path').eq('workspace_id', next.id).maybeSingle<Store>(),
        supabase.from('coa_accounts').select('id,category,is_cash_bank').eq('workspace_id', next.id).eq('is_active', true),
        supabase
          .from('pos_shifts')
          .select('id,shift_code,cashier_name,opened_at,opening_cash,status')
          .eq('workspace_id', next.id)
          .eq('status', 'open')
          .maybeSingle<Shift>(),
        supabase.auth.getUser(),
      ]);
      if (items.error) throw Error('Katalog tidak dapat dimuat.');
      setProducts((items.data ?? []) as Product[]);
      setAccounts((accountList.data ?? []) as Account[]);
      setEmail(session.data.user?.email ?? '');
      setShift(openShift.data ?? null);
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
  const cashAccount = accounts.find((account) => account.category === 'asset' && account.is_cash_bank);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        (product.barcode ?? '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const subtotal = cartSubtotal(cart);
  const quote = quoteDiscount(subtotal, discountText);
  const total = quote?.total ?? 0;
  const received = digits(cash);
  const change = received - total;

  function stockOf(product: Product) {
    return product.track_stock === false ? Infinity : Number(product.stock ?? 0);
  }

  const add = useCallback((product: Product) => {
    const available = stockOf(product);
    if (available <= 0) return;
    setPaid(null);
    setPayError('');
    setCart((old) => {
      const found = old.find((line) => line.product.id === product.id);
      if (found) {
        if (found.qty + 1 > available) return old;
        return old.map((line) => (line.product.id === product.id ? { ...line, qty: line.qty + 1 } : line));
      }
      return [...old, { product, qty: 1 }];
    });
  }, []);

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

  async function openShift() {
    if (!scope || shiftBusy) return;
    setShiftBusy(true);
    setShiftError('');
    try {
      const code = 'SHIFT-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
      const result = await supabase
        .from('pos_shifts')
        .insert({
          workspace_id: scope.id,
          shift_code: code,
          cashier_name: email || 'Kasir',
          opening_cash: digits(openingCash),
        })
        .select('id,shift_code,cashier_name,opened_at,opening_cash,status')
        .single<Shift>();
      if (result.error || !result.data) throw Error(result.error?.message ?? 'Shift gagal dibuka.');
      setShift(result.data);
      setClosed(null);
      setOpeningCash('');
    } catch (e) {
      setShiftError(
        e instanceof Error && /duplicate key/i.test(e.message)
          ? 'Masih ada shift terbuka di workspace ini.'
          : 'Shift gagal dibuka. Pastikan sql 11 sudah dijalankan.'
      );
    } finally {
      setShiftBusy(false);
    }
  }

  async function cashSalesSince(openedAt: string) {
    if (!scope || !cashAccount) return 0;
    const result = await supabase
      .from('journal_lines')
      .select('debit, journals!inner(workspace_id,source_type,status,created_at,memo)')
      .eq('account_id', cashAccount.id)
      .eq('journals.workspace_id', scope.id)
      .eq('journals.source_type', 'pos_sale')
      .eq('journals.status', 'posted')
      .gte('journals.created_at', openedAt);
    if (result.error) throw Error('Penjualan tunai shift tidak dapat dihitung.');
    type Row = { debit: number | null; journals: { memo: string | null } | null };
    return ((result.data ?? []) as unknown as Row[])
      .filter((row) => (row.journals?.memo ?? '').startsWith('POS cash'))
      .reduce((sum, row) => sum + Number(row.debit ?? 0), 0);
  }

  async function closeShift() {
    if (!shift || shiftBusy) return;
    setShiftBusy(true);
    setShiftError('');
    try {
      const expected = Number(shift.opening_cash) + (await cashSalesSince(shift.opened_at));
      const counted = digits(countedCash);
      const variance = counted - expected;
      const result = await supabase
        .from('pos_shifts')
        .update({
          closed_at: new Date().toISOString(),
          expected_cash: expected,
          counted_cash: counted,
          variance_amount: variance,
          status: 'closed',
        })
        .eq('id', shift.id)
        .eq('status', 'open')
        .select('id')
        .single();
      if (result.error || !result.data) throw Error();
      setClosed({ expected, counted, variance });
      setShift(null);
      setClosing(false);
      setCountedCash('');
    } catch {
      setShiftError('Shift gagal ditutup. Coba lagi.');
    } finally {
      setShiftBusy(false);
    }
  }

  async function pay() {
    if (!scope || cart.length === 0 || paying || !quote) return;
    if (!shift) {
      setPayError('Buka shift dulu sebelum menerima pembayaran.');
      return;
    }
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
      const revenue = accounts.find((account) => account.category === 'revenue');
      const inventory = accounts.find((account) => account.category === 'asset' && !account.is_cash_bank);
      const cogs = accounts.find((account) => account.category === 'expense');
      if (!cashAccount || !revenue || !inventory || !cogs) throw Error('Invalid checkout accounts');
      const rpcArgs: Record<string, unknown> = {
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
      };
      if (quote.discount > 0) rpcArgs.p_discount = quote.discount;
      const result = await supabase.rpc('pos_checkout_atomic', rpcArgs);
      if (result.error) throw Error(result.error.message || 'Pembayaran ditolak.');
      setPaid({
        lines: cart,
        subtotal: result.data?.subtotal ?? subtotal,
        discount: result.data?.discount ?? quote.discount,
        total: result.data?.total ?? total,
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
        Memuat katalog, shift, dan profil toko...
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

  const printRule = '@media print { @page { size: ' + (store?.paper_mm ?? 58) + 'mm auto; margin: 3mm } }';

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

      {shift ? (
        <div className="mumtaz-card flex flex-wrap items-center justify-between gap-3 border-sky-300 bg-sky-50/70 p-4">
          <p className="text-sm text-slate-800">
            <span className="font-bold">{shift.shift_code}</span> dibuka{' '}
            {new Date(shift.opened_at).toLocaleString('id-ID')} oleh {shift.cashier_name}. Kas awal{' '}
            <span className="font-semibold">{rupiah(shift.opening_cash)}</span>.
          </p>
          <button
            type="button"
            onClick={() => {
              setClosing(true);
              setShiftError('');
            }}
            className="rounded-xl border border-pink-300 bg-white px-3.5 py-2 text-sm font-bold text-pink-900 hover:bg-pink-50"
          >
            Tutup shift
          </button>
        </div>
      ) : closed ? (
        <div className="mumtaz-card space-y-1 border-sky-300 bg-sky-50/70 p-4 text-sm text-slate-800">
          <p className="font-bold text-slate-900">Shift ditutup</p>
          <p>Kas seharusnya {rupiah(closed.expected)}, dihitung {rupiah(closed.counted)}.</p>
          <p className="font-semibold">
            {closed.variance === 0
              ? 'Tidak ada selisih.'
              : closed.variance > 0
                ? 'Lebih ' + rupiah(closed.variance)
                : 'Kurang ' + rupiah(-closed.variance)}
          </p>
        </div>
      ) : (
        <div className="mumtaz-card space-y-3 border-sky-300 bg-sky-50/70 p-4">
          <p className="text-sm text-slate-800">
            Belum ada shift terbuka. Isi kas awal di laci, lalu buka shift sebelum menerima pembayaran.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-sm font-semibold text-slate-800">
              Kas awal
              <input
                className="mumtaz-input mt-1 w-44"
                inputMode="numeric"
                placeholder="0"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
              />
            </label>
            <button type="button" className="mumtaz-btn-primary" onClick={openShift} disabled={shiftBusy}>
              {shiftBusy ? 'Membuka...' : 'Buka shift'}
            </button>
          </div>
          {shiftError && (
            <p role="alert" className="text-sm font-medium text-pink-900">
              {shiftError}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <section className="space-y-4">
          <div className="mumtaz-card flex items-center gap-2 p-3">
            <div className="relative flex-1">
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
                  const hit = products.find((product) => (product.barcode ?? '').toLowerCase() === q && q !== '');
                  if (hit) {
                    add(hit);
                    setSearch('');
                  }
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => setScanning(true)}
              aria-label="Pindai barcode dengan kamera"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-white text-sky-800 hover:bg-sky-50"
            >
              <Camera size={18} aria-hidden="true" />
            </button>
          </div>

          {visible.length === 0 ? (
            <div className="mumtaz-card space-y-2 p-10 text-center">
              <ShoppingCart size={30} className="mx-auto text-sky-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                {products.length === 0 ? 'Belum ada barang di POS' : 'Barang tidak ditemukan'}
              </h2>
              <p className="text-sm text-slate-700">
                {products.length === 0
                  ? 'Tambah barang di Katalog dan pastikan kolom Di POS berstatus Tampil.'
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
                  {cart.reduce((count, line) => count + line.qty, 0)}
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
              <p className="py-6 text-center text-sm text-slate-600">Ketuk barang untuk menambah pesanan.</p>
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
              <p>Subtotal: {rupiah(subtotal)}</p>
              <label className="block text-sm font-semibold">Diskon nominal (Rp)
                <input className="mumtaz-input mt-1" inputMode="numeric" value={discountText} placeholder="0"
                  disabled={!cart.length || paying} onChange={(e) => setDiscountText(e.target.value)} />
              </label>
              {!!cart.length && !quote && <p role="alert">Diskon harus rupiah bulat, minimal nol dan kurang dari subtotal.</p>}
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">Total</span>
                <span className="text-xl font-bold text-slate-900">{quote || !cart.length ? rupiah(total) : '—'}</span>
              </div>

              <fieldset className="space-y-2">
                <legend className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">Pembayaran</legend>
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
                    <img src={qris} alt="QRIS toko" className="mx-auto max-h-56 w-auto rounded-lg bg-white p-2" />
                    <p className="mt-2 text-xs font-medium text-slate-700">
                      Pindai QRIS, pastikan pembayaran masuk, lalu tekan Bayar.
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-2 text-xs font-medium text-pink-900">
                    QRIS belum diunggah. Buka Profil untuk menambah gambar QRIS statis.
                  </p>
                )}

                {method === 'cash' && quote && received > 0 && (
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
                disabled={!quote || cart.length === 0 || paying || !canSell || !shift}
                className="mumtaz-btn-pink w-full py-3 text-base"
              >
                {paying ? 'Memproses...' : quote ? 'Bayar ' + rupiah(total) : 'Bayar'}
              </button>
              {!shift && canSell && (
                <p className="text-center text-xs font-medium text-slate-600">
                  Tombol bayar aktif setelah shift dibuka.
                </p>
              )}
            </div>
          </div>

          {paid && (
            <div className="mumtaz-card space-y-3 p-4">
              <style>{printRule}</style>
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
                <p className="flex justify-between text-xs"><span>Subtotal</span><span>{rupiah(paid.subtotal)}</span></p>
                <p className="flex justify-between text-xs"><span>Diskon</span><span>−{rupiah(paid.discount)}</span></p>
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
              <button type="button" onClick={() => window.print()} className="mumtaz-btn-primary w-full">
                <Printer size={16} aria-hidden="true" />
                <span>Cetak struk</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {scanning && (
        <Scanner
          onClose={() => setScanning(false)}
          onDetect={(code) => {
            const hit = products.find((product) => (product.barcode ?? '') === code);
            setScanning(false);
            if (hit) add(hit);
            else setPayError('Barcode ' + code + ' tidak ada di katalog.');
          }}
        />
      )}

      {closing && shift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-sky-200 bg-white p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">Tutup shift</h2>
              <button
                type="button"
                onClick={() => setClosing(false)}
                aria-label="Batal tutup shift"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-pink-50"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-slate-700">
              Hitung uang fisik di laci, lalu masukkan jumlahnya. Kas seharusnya dihitung dari kas awal
              ditambah penjualan tunai selama shift.
            </p>
            <label className="block text-sm font-semibold text-slate-800">
              Uang fisik dihitung
              <input
                className="mumtaz-input mt-1"
                inputMode="numeric"
                placeholder="0"
                value={countedCash}
                onChange={(e) => setCountedCash(e.target.value)}
              />
            </label>
            {shiftError && <p role="alert" className="text-sm font-medium text-pink-900">{shiftError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClosing(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Batal
              </button>
              <button type="button" className="mumtaz-btn-pink" onClick={closeShift} disabled={shiftBusy}>
                {shiftBusy ? 'Menutup...' : 'Tutup shift'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
