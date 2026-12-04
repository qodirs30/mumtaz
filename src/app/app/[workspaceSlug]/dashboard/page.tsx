import Link from 'next/link';
import { Receipt, Boxes, Truck, UserRound, ArrowRight } from 'lucide-react';

export const metadata = { title: 'Dashboard' };

export default function DashboardPage({ params }: { params: { workspaceSlug: string } }) {
  const base = '/app/' + encodeURIComponent(params.workspaceSlug);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-sky-800">Ruang toko / {params.workspaceSlug}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        </div>
        <Link href={`${base}/kasir`} className="mumtaz-btn-pink self-start sm:self-auto">
          <Receipt size={17} aria-hidden="true" />
          <span>Buka kasir</span>
        </Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="mumtaz-card flex flex-col justify-between gap-5 bg-gradient-to-br from-sky-50 via-white to-pink-50 p-6 sm:p-7">
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900">Meja kasir</h2>
            <p className="text-sm leading-relaxed text-slate-700">
              Cari barang atau pindai barcode, atur jumlah, lalu terima pembayaran tunai atau QRIS.
              Stok dan jurnal langsung tercatat setelah pembayaran berhasil.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={`${base}/kasir`} className="mumtaz-btn-primary">
              Mulai transaksi
            </Link>
            <Link
              href={`${base}/profil`}
              className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-pink-800 transition-colors hover:bg-pink-50"
            >
              <UserRound size={16} aria-hidden="true" />
              <span>Atur struk dan QRIS</span>
            </Link>
          </div>
        </section>

        <section className="mumtaz-card p-6">
          <h2 className="mb-3 text-base font-bold text-slate-900">Operasional toko</h2>
          <div className="grid gap-2.5">
            <Link
              href={`${base}/inventori/katalog`}
              className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/60 px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-sky-100/70"
            >
              <span className="flex items-center gap-2.5">
                <Boxes size={18} className="text-sky-700" aria-hidden="true" />
                Katalog barang dan stok
              </span>
              <ArrowRight size={16} className="text-slate-500" aria-hidden="true" />
            </Link>
            <Link
              href={`${base}/pemasok`}
              className="flex items-center justify-between rounded-xl border border-pink-200 bg-pink-50/60 px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-pink-100/70"
            >
              <span className="flex items-center gap-2.5">
                <Truck size={18} className="text-pink-700" aria-hidden="true" />
                Daftar pemasok
              </span>
              <ArrowRight size={16} className="text-slate-500" aria-hidden="true" />
            </Link>
            <Link
              href={`${base}/profil`}
              className="flex items-center justify-between rounded-xl border border-sky-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-sky-50"
            >
              <span className="flex items-center gap-2.5">
                <UserRound size={18} className="text-sky-700" aria-hidden="true" />
                Profil toko, printer, QRIS
              </span>
              <ArrowRight size={16} className="text-slate-500" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <section className="mumtaz-card flex flex-wrap items-center justify-between gap-3 p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">Ringkasan keuangan</h2>
          <p className="mt-1.5 text-sm text-slate-700">
            Omzet, HPP, dan laba kotor dihitung dari jurnal kasir per rentang tanggal.
          </p>
        </div>
        <Link href={`${base}/laporan`} className="mumtaz-btn-primary">
          Buka laporan penjualan
        </Link>
      </section>
    </div>
  );
}
