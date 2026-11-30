
import React from 'react';
import AIChatBox from '@/components/ai/AIChatBox';

export default function WorkspacePage({ params }: { params: { workspaceSlug: string } }) {
  return (
    <div className="max-w-4xl mx-auto py-12">
      <div className="mb-12">
        <h1 className="text-4xl font-bold mb-2">Selamat pagi, qodir</h1>
        <p className="text-gray-400 text-lg">
          6 tim AI siap bekerja untuk usaha Anda. Ceritakan saja transaksinya atau tanyakan apa pun, tidak perlu paham akuntansi.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-4 mb-12">
        <KPICard title="Penjualan hari ini" value="Rp 0" subtext="0 transaksi" />
        <KPICard title="Saldo kas & bank" value="Rp 0" subtext="per hari ini" />
        <KPICard title="Piutang telat bayar" value="Rp 0" subtext="0 pelanggan" />
      </div>

      {/* Module Grid */}
      <div className="grid grid-cols-3 gap-4 mb-12">
        <ModuleCard icon="🛒" title="Penjualan" desc="Invoice, pesanan & pelanggan" />
        <ModuleCard icon="📦" title="Pembelian" desc="Tagihan & pesanan ke pemasok" />
        <ModuleCard icon="🏬" title="Inventori" desc="Stok barang & gudang" />
        <ModuleCard icon="💰" title="Keuangan" desc="Kas, bank & uang muka" />
        <ModuleCard icon="⚖️" title="Akuntansi" desc="Jurnal & buku besar" />
        <ModuleCard icon="📄" title="Laporan" desc="Laba rugi, neraca & arus kas" />
      </div>

      {/* AI Input Area */}
      <AIChatBox workspaceSlug={params.workspaceSlug} />
    </div>
  );
}

function KPICard({ title, value, subtext }: { title: string; value: string; subtext: string }) {
  return (
    <div className="bg-[#0f0f0f] border border-[#1a1a1a] p-5 rounded-2xl">
      <div className="text-xs text-gray-500 mb-1">{title}</div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      <div className="text-[10px] text-gray-600">{subtext}</div>
    </div>
  );
}

function ModuleCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="bg-[#0f0f0f] border border-[#1a1a1a] p-5 rounded-2xl hover:border-[#22c55e]/50 cursor-pointer transition-all group">
      <div className="text-2xl mb-3 p-2 bg-[#1a1a1a] w-fit rounded-xl group-hover:scale-110 transition-transform">{icon}</div>
      <div className="font-bold text-sm mb-1">{title}</div>
      <div className="text-xs text-gray-500 leading-relaxed">{desc}</div>
    </div>
  );
}
