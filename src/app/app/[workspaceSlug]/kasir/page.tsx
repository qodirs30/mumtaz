'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Camera,
  CameraOff,
  Minus,
  Plus,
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
  category?: string | null;
};

type Line = { product: Product; qty: number };
type Store = { name: string; address: string; paper_mm: number; qris_path: string | null };
import Receipt from './receipt/Receipt';
import {snapshot,type ReceiptData} from './receipt/model';
import { enqueueOfflineSale, isNetworkError } from '@/lib/offline/sync';
import {remember,attemptSlot,type Attempt} from './receipt/attempt';
import Link from 'next/link';
import './cashier.css';
type Shift = {
  id: string;
  shift_code: string;
  cashier_name: string;
  opened_at: string;
  opening_cash: number;
  status: string;
};
type Account = { id: string; code: string; category: string | null; is_cash_bank: boolean | null };

const rupiah = (value: number) => 'Rp ' + value.toLocaleString('id-ID');
const digits = (value: string) => Math.round(Number(value.replace(/[^0-9]/g, '')) || 0);

function explain(message: string) {
  if (/Insufficient or invalid stock/i.test(message)) return 'Stok salah satu barang tidak cukup. Muat ulang daftar barang.';
  if (/stale price|total mismatch/i.test(message)) return 'Harga barang berubah. Muat ulang katalog lalu ulangi.';
  if (/Invalid checkout accounts/i.test(message)) return 'Akun COA belum lengkap. Jalankan sql 10_coa_seed.sql di Supabase.';
  if (/Checkout not permitted|identity mismatch/i.test(message)) return 'Akun ini tidak punya izin melakukan pembayaran.';
  if (/duplicate cart line/i.test(message)) return 'Ada barang ganda di keranjang. Kosongkan lalu susun ulang.';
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

import { createFrameDecoder } from '@/lib/barcode/scanner';

function Scanner({ onClose, onDetect }: { onClose: () => void; onDetect: (code: string) => boolean }) {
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
        if (!navigator.mediaDevices?.getUserMedia) {
                  setMessage('Akses kamera tidak tersedia. Gunakan HTTPS atau ketik barcode di kolom cari.');
                  return;
                }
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
        element.muted = true;
        element.playsInline = true;
        element.srcObject = stream;
        await element.play();
        if (closed) return;
        const decode = await createFrameDecoder();
        if (closed) return;
        setMessage('Arahkan kamera ke barcode atau QR.');
        const frame = async () => {
          if (closed) return;
          try {
            const code = await decode(element);
            if (closed) return;
            if (code) {
                          if (detect.current(code)) return;
                          setMessage('Barcode ' + code + ' tidak ada di katalog.');
            }
            timer = setTimeout(frame, 200);
          } catch {
            if (closed) return;
            timer = setTimeout(frame, 250);
          }
        };
        await frame();
      } catch (error) {
              stream?.getTracks().forEach(track => track.stop());
              if (closed) return;
              const name = error instanceof DOMException ? error.name : '';
              setMessage(name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser.' :
                name === 'NotFoundError' ? 'Kamera tidak ditemukan.' : name === 'NotReadableError' ?
                'Kamera tidak dapat diakses. Periksa apakah sedang digunakan aplikasi lain.' : 'Pemindai gagal dimulai. Ketik barcode di kolom cari.');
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
        <video ref={video} autoPlay muted playsInline className="w-full rounded-xl border border-sky-200 bg-slate-900" />
        <p role="status" className="mt-2 text-xs font-medium text-slate-700">
          {message}
        </p>
      </div>
    </div>
  );
}

function KasirPage({ params }: { params: { workspaceSlug: string } }) {
  const [scope, setScope] = useState<Scope | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [identity,setIdentity]=useState('');
  const [pending,setPending]=useState<Attempt|null>(null);
  const submitting=useRef(false);
  const [qris, setQris] = useState('');
  const [shift, setShift] = useState<Shift | null>(null);
  const [storeProfile, setStoreProfile] = useState<Store & { social_media?: string | null; logo_path?: string | null } | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [cart, setCart] = useState<Line[]>([]);
  const [method, setMethod] = useState<'cash' | 'qrish'>('cash');
  const [discountText, setDiscountText] = useState('');
  useEffect(() => { if (!cart.length) setDiscountText(''); }, [cart.length]);
  const [cash, setCash] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [nameSupported, setNameSupported] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const orderHeading = useRef<HTMLHeadingElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  function switchPane(order: boolean) {
    setShowOrder(order);
    requestAnimationFrame(() => (order ? orderHeading.current : searchInput.current)?.focus());
  }
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [paid, setPaid] = useState<ReceiptData | null>(null);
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
      const [items, profile, accountList, openShift, session, capability] = await Promise.all([
        catalogItems(next.id),
        supabase.from('store_profiles').select('name,address,paper_mm,qris_path,logo_path,social_media').eq('workspace_id', next.id).maybeSingle<Store & { social_media?: string | null; logo_path?: string | null }>(),
        supabase.from('coa_accounts').select('id,code,category,is_cash_bank').eq('workspace_id', next.id).eq('is_active', true),
        supabase
          .from('pos_shifts')
          .select('id,shift_code,cashier_name,opened_at,opening_cash,status')
          .eq('workspace_id', next.id)
          .eq('status', 'open')
          .maybeSingle<Shift>(),
        supabase.auth.getUser(),
                supabase.rpc('pos_receipt_customer_name_supported'),
              ]);
              setNameSupported(!capability.error && capability.data === true);
      if (items.error) throw Error('Katalog tidak dapat dimuat.');
      setProducts((items.data ?? []) as Product[]);
      if (accountList.error) throw Error('Akun COA tidak dapat dimuat.');
      setAccounts((accountList.data ?? []) as Account[]);
      setEmail(session.data.user?.email ?? '');
      setShift(openShift.data ?? null);
      const data = profile.data ?? null;
      setStoreProfile(data);
      if (!session.data.user) throw Error('Sesi berakhir.');
      setIdentity(session.data.user.id);
      const saved=sessionStorage.getItem(attemptSlot(session.data.user.id,next.id));
      setPending(saved===null?null:JSON.parse(saved));
      let qrisUrl = '';
      if (data?.qris_path) {
        const signed = await supabase.storage.from('store-profile').createSignedUrl(data.qris_path, 3600);
        qrisUrl = signed.data?.signedUrl ?? '';
      }
      setQris(qrisUrl);
      try {
        localStorage.setItem(
          `mumtaz.kasir.cache.${params.workspaceSlug}`,
          JSON.stringify({
            scope: next,
            products: items.data ?? [],
            accounts: accountList.data ?? [],
            email: session.data.user?.email ?? '',
            identity: session.data.user.id,
            shift: openShift.data ?? null,
            storeProfile: data,
            nameSupported: !capability.error && capability.data === true,
          })
        );
      } catch {}
    } catch (e) {
      let restored = false;
      try {
        const raw = localStorage.getItem(`mumtaz.kasir.cache.${params.workspaceSlug}`);
        if (raw) {
          const cached = JSON.parse(raw);
          setScope(cached.scope ?? null);
          setProducts(cached.products ?? []);
          setAccounts(cached.accounts ?? []);
          setEmail(cached.email ?? '');
          setIdentity(cached.identity ?? '');
          setShift(cached.shift ?? null);
          setStoreProfile(cached.storeProfile ?? null);
          setNameSupported(Boolean(cached.nameSupported));
          restored = Boolean(cached.scope && cached.identity);
        }
      } catch {}
      if (!restored) {
        setError(e instanceof Error ? e.message : 'Kasir tidak dapat dimuat.');
      }
    } finally {
      setLoading(false);
    }
  }, [params.workspaceSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const canSell = scope ? ['owner', 'admin', 'cashier'].includes(scope.role) : false;
  const cashAccount = accounts.find((account) => account.code === '1-1000' && account.category === 'asset' && account.is_cash_bank);

  const revenue = accounts.find((account) => account.code === '4-1000' && account.category === 'revenue');
  const inventory = accounts.find((account) => account.code === '1-2000' && account.category === 'asset' && !account.is_cash_bank);
  const cogs = accounts.find((account) => account.code === '5-1000' && account.category === 'expense');
  const postingReady = !!(cashAccount && revenue && inventory && cogs);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const product of products) {
      const cat = product.category?.trim();
      if (cat) set.add(cat);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id-ID'));
  }, [products]);

  const hasUncategorized = useMemo(
    () => products.some((product) => !product.category?.trim()),
    [products]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((product) => {
      if (selectedCategory) {
        const cat = (product.category ?? '').trim();
        if (selectedCategory === '__uncategorized__') {
          if (cat) return false;
        } else if (cat !== selectedCategory) {
          return false;
        }
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        (product.barcode ?? '').toLowerCase().includes(q)
      );
    });
  }, [products, search, selectedCategory]);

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
    if (!scope || !cashAccount) throw Error('Akun kas tidak ditemukan.');
    type Row = {debit:number|null;credit:number|null};
    let sum=0;
    for(let offset=0;;offset+=500){
      const result=await supabase.from('journal_lines')
        .select('id,debit,credit,journals!inner(workspace_id,source_type,status,created_at,memo)')
        .eq('account_id',cashAccount.id).eq('journals.workspace_id',scope.id)
        .eq('journals.source_type','pos_sale').eq('journals.status','posted')
        .like('journals.memo','POS cash%').gte('journals.created_at',openedAt)
        .order('id').range(offset,offset+499);
      if(result.error) throw Error('Penjualan tunai shift tidak dapat dihitung.');
      const rows:Row[]=result.data??[];
      sum=rows.reduce((n,row)=>n+Number(row.debit??0)-Number(row.credit??0),sum);
      if(rows.length<500) return sum;
    }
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
    if (!scope || !canSell || submitting.current) return;
    submitting.current=true;setPaying(true);setPayError('');
    try {
      const offlineNow = typeof navigator !== 'undefined' && !navigator.onLine;
      let cashier = identity;
      if (!offlineNow) {
        try {
          const userRes = await supabase.auth.getUser();
          cashier = userRes.data.user?.id ?? '';
        } catch (authErr) {
          if (!isNetworkError(authErr)) throw authErr;
        }
      }
      if(!cashier || cashier!==identity) throw Error('Sesi berubah. Muat ulang kasir.');
      const slot=attemptSlot(cashier,scope.id);
      let attempt=pending;
      if (!attempt) {
        if (!cart.length || !quote || !shift) throw Error('Periksa keranjang dan shift.');
        if (method==='qrish' && !qris && !offlineNow) throw Error('QRIS belum diunggah.');
        if (method==='cash' && received<total) throw Error('Uang diterima kurang dari total belanja.');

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
        if (customerName.trim()) {
          if (!nameSupported) throw Error('Nama pelanggan belum didukung database.');
          rpcArgs.customer_name = customerName.trim();
        }
        rpcArgs.p_discount = quote.discount;
        rpcArgs.received = method === 'cash' ? received : total;
        attempt=remember(sessionStorage,slot,rpcArgs);
        setPending(attempt);
      }
      if(attempt.sale.p_cashier_id!==cashier || attempt.sale.p_workspace_id!==scope.id) throw Error('Identitas pembayaran tidak cocok.');
      if (attempt.sale.customer_name && !nameSupported) throw Error('Nama pelanggan belum didukung database. Hubungi admin sebelum melanjutkan pembayaran ini.');

      const saveOffline = () => {
        const mappedLines = cart.map((line) => ({
          name: line.product.name,
          sku: line.product.sku ?? null,
          qty: line.qty,
          price: line.product.sell_price,
        }));
        if (!mappedLines.length) return;
        const localReceipt: ReceiptData = {
          id: 'OFFLINE-' + attempt!.key.slice(0, 6).toUpperCase(),
          at: new Date().toISOString(),
          lines: mappedLines as ReceiptData['lines'],
          subtotal: Number(attempt!.sale.p_total_amount) + Number(attempt!.sale.p_discount ?? 0),
          discount: Number(attempt!.sale.p_discount ?? 0),
          total: Number(attempt!.sale.p_total_amount),
          method: attempt!.sale.p_payment_method === 'qrish' ? 'qrish' : 'cash',
          received: Number(attempt!.sale.received),
          customer_name: typeof attempt!.sale.customer_name === 'string' ? attempt!.sale.customer_name : null,
          store: {
            name: storeProfile?.name || params.workspaceSlug,
            address: storeProfile?.address || '',
            paper_mm: storeProfile?.paper_mm === 80 ? 80 : 58,
            logo_path: storeProfile?.logo_path ?? null,
            social_media: storeProfile?.social_media ?? null,
          },
        };
        enqueueOfflineSale({
          key: attempt!.key,
          workspaceId: scope.id,
          sale: attempt!.sale,
          receipt: localReceipt,
          createdAt: localReceipt.at,
        });
        sessionStorage.removeItem(slot);
        setPending(null);
        setPaid(localReceipt);
        setProducts((prev) =>
          prev.map((p) => {
            const sold = cart.find((c) => c.product.id === p.id);
            if (!sold || p.stock === null) return p;
            return { ...p, stock: Math.max(0, Number(p.stock) - sold.qty) };
          })
        );
        setCustomerName('');
        setShowOrder(false);
        setCart([]);
        setCash('');
      };

      if (offlineNow) {
        saveOffline();
        return;
      }

      let result;
      try {
        result=await supabase.rpc('pos_pay_v2',{p_workspace_id:scope.id,p_key:attempt.key,p_sale:attempt.sale});
      } catch (rpcErr) {
        if (isNetworkError(rpcErr) && cart.length > 0) {
          saveOffline();
          return;
        }
        throw rpcErr;
      }
      if(result.error) {
        if (isNetworkError(result.error) && cart.length > 0) {
          saveOffline();
          return;
        }
        // Explicit database rejection rolled back. Transport failures are ambiguous.
        if(['P0001','23514','22023','42501'].includes(result.error.code)) {
          setPending(null);sessionStorage.removeItem(slot);
        }
        throw Error(result.error.message);
      }
      const confirmed=snapshot.safeParse(result.data);
      if(!confirmed.success) throw Error('Struk belum terkonfirmasi. Periksa riwayat atau coba lagi dengan kunci yang sama.');
      if (attempt.sale.customer_name && result.data?.customer_name !== attempt.sale.customer_name) {
        throw Error('Nama pelanggan tidak cocok dengan struk. Periksa riwayat dan hubungi admin. Jangan bayar lagi.');
      }
      sessionStorage.removeItem(slot);setPending(null);setPaid(confirmed.data);
      setCustomerName('');setShowOrder(false);
      setCart([]);setCash('');void load();
    } catch(e) {setPayError(e instanceof Error?explain(e.message):'Status pembayaran belum terkonfirmasi.');}
    finally {submitting.current=false;setPaying(false);}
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

  return (
    <div className="pos-desk mx-auto max-w-7xl" data-pane={showOrder ? 'order' : 'catalog'}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Kasir</h1>
        </div>
        <Link className="pos-link" href={`/app/${params.workspaceSlug}/kasir/riwayat`}>Riwayat struk dan retur</Link>
        {!canSell && (
          <p className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2 text-sm font-semibold text-pink-900">
            Peran akun ini hanya bisa melihat katalog.
          </p>
        )}
      </header>

      {pending && <section className="mumtaz-card p-4"><h2>Pembayaran menunggu konfirmasi</h2><p>{rupiah(Number(pending.sale.p_total_amount))} · {String(pending.sale.p_payment_method)}</p><p>Jangan buat pembayaran baru. Coba lagi untuk mendapatkan struk yang sama.</p><button className="mumtaz-btn-primary" disabled={paying} onClick={pay}>Periksa pembayaran</button>{payError && <p role="alert">{payError}</p>}</section>}
      <fieldset disabled={paying || !!pending} className="pos-work min-w-0">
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

      <nav className="pos-tabs" aria-label="Tampilan kasir"><button type="button" className="pos-link" aria-pressed={!showOrder} onClick={() => switchPane(false)}>Katalog</button><button type="button" className="pos-link" aria-pressed={showOrder} onClick={() => switchPane(true)}>Pesanan ({cart.reduce((n,l)=>n+l.qty,0)})</button></nav>
      <div className="pos-panes">
        <section className="pos-catalog" aria-label="Katalog barang">
          <div className="mumtaz-card flex flex-wrap items-center gap-2 p-3 sm:flex-nowrap">
            <div className="relative min-w-0 flex-1 basis-full sm:basis-auto">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                className="mumtaz-input pl-10"
                ref={searchInput}
                aria-label="Cari atau pindai barang"
                placeholder="Cari nama, SKU, atau pindai barcode"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (!canSell || e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                  const q = search.trim().toLowerCase();
                  const hit = products.find((product) => (product.barcode ?? '').toLowerCase() === q && q !== '');
                  if (hit) {
                    add(hit);
                    setSearch('');
                  }
                }}
              />
            </div>
            <select
              aria-label="Filter kategori"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="mumtaz-input min-w-0 flex-1 sm:w-44 sm:flex-none"
            >
              <option value="">Semua kategori</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              {hasUncategorized && categories.length > 0 && (
                <option value="__uncategorized__">Tanpa kategori</option>
              )}
            </select>
            <button
              type="button"
              disabled={!canSell}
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
                  : 'Coba kata kunci atau pilih kategori lain.'}
              </p>
              {(search || selectedCategory) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('');
                  }}
                  className="mt-1 text-xs font-bold text-sky-800 underline"
                >
                  Reset pencarian & kategori
                </button>
              )}
            </div>
          ) : (
            <div className="pos-products">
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

        <section className="pos-order mumtaz-card" aria-label="Pesanan">
                  <div className="pos-details p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 tabIndex={-1} ref={orderHeading} className="flex items-center gap-2 text-base font-bold text-slate-900">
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
              <label className="block text-sm font-semibold">Nama pelanggan (opsional)
                <input className="mumtaz-input mt-1" value={customerName} disabled={!nameSupported} onChange={e => setCustomerName(e.target.value)} />
              </label>
              {!nameSupported && <p className="text-sm">Nama pelanggan belum tersedia. Pembayaran tanpa nama tetap bisa dilakukan.</p>}
              <p>Subtotal: {rupiah(subtotal)}</p>
              <label className="block text-sm font-semibold">Diskon nominal (Rp)
                <input className="mumtaz-input mt-1" inputMode="numeric" value={discountText} placeholder="0"
                  disabled={!cart.length || paying} onChange={(e) => setDiscountText(e.target.value)} />
              </label>
              {!!cart.length && !quote && <p role="alert">Diskon harus rupiah bulat, minimal nol dan kurang dari subtotal.</p>}
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">Total</span>
                <span className="text-xl font-bold text-slate-900">{quote || !cart.length ? rupiah(total) : 'Periksa diskon'}</span>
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

                {method === 'cash' && <button type="button" className="pos-link" disabled={!cart.length || !quote} onClick={() => setCash(String(total))}>Uang pas</button>}
                {method === 'cash' && quote && received > 0 && (
                  <p className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">Kembalian</span>
                    <span className={change < 0 ? 'font-bold text-pink-800' : 'font-bold text-sky-900'}>
                      {change < 0 ? 'Kurang ' + rupiah(-change) : rupiah(change)}
                    </span>
                  </p>
                )}
              </fieldset>

            </div>
          </div>
          <div className="pos-footer">
              {payError && !pending && (
                <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-2 text-sm font-medium text-pink-900">
                  {payError}
                </p>
              )}

              <button
                type="button"
                onClick={pay}
                disabled={(method === 'cash' ? received < total : !qris) || !postingReady || !quote || cart.length === 0 || paying || !canSell || !shift}
                className="mumtaz-btn-pink w-full py-3 text-base"
              >
                {paying ? 'Memproses...' : quote ? 'Bayar ' + rupiah(total) : 'Bayar'}
              </button>
              {!postingReady && <p role="alert">Akun COA untuk penjualan belum lengkap.</p>}
              {!shift && canSell && (
                <p className="text-center text-xs font-medium text-slate-600">
                  Tombol bayar aktif setelah shift dibuka.
                </p>
              )}
          </div>
        </section>
      </div>

      </fieldset>
      {paid && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="paid-modal-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPaid(null);
          }}
        >
          <div className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 id="paid-modal-title" className="text-lg font-bold text-slate-900">
                  Pembayaran berhasil
                </h2>
                {paid.id.startsWith('OFFLINE-') ? (
                  <p className="mt-0.5 text-xs font-semibold text-amber-800">
                    Tersimpan offline — otomatis diupload saat internet menyala.
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-600">
                    Struk siap dicetak atau lanjut ke transaksi berikutnya.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPaid(null)}
                aria-label="Tutup struk"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <Receipt data={paid} />

            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  setPaid(null);
                  requestAnimationFrame(() => searchInput.current?.focus());
                }}
                className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Transaksi baru
              </button>
            </div>
          </div>
        </div>
      )}
      {scanning && (
        <Scanner
          onClose={() => setScanning(false)}
          onDetect={(code) => {
            const hit = products.find((product) => (product.barcode ?? '') === code);
            if (!hit) return false;
                        add(hit);
                        setScanning(false);
                        return true;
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
              ditambah penjualan tunai dan dikurangi retur tunai selama shift.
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

export default function Page({params}:{params:{workspaceSlug:string}}) {return <KasirPage key={params.workspaceSlug} params={params}/>;}
