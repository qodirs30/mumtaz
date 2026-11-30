
'use client';

import React from 'react';

export default function DashboardPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-white mb-1">
            DASHBOARD<span className="text-[#22c55e]">.</span>
          </h1>
          <p className="text-gray-500 text-sm font-medium">Ringkasan performa bisnis hari ini</p>
        </div>
        <div className="flex items-center gap-3 bg-[#0a0a0a] border border-[#1a1a1a] px-4 py-2 rounded-xl text-xs font-bold hover:border-[#22c55e]/50 transition-all group">
          <span className="text-gray-500 group-hover:text-[#22c55e]">📅</span>
          <span className="uppercase tracking-widest">Bulan ini</span>
          <span className="text-gray-700">|</span>
          <span className="text-[#22c55e]">27 Nov 2026</span>
        </div>
      </div>

      {/* Row 1: KPI Utama */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KPIBox title="Kas & bank saat ini" value="Rp 128.500.000" detail="Saldo hari ini · ↗ 12% dari bulan lalu" icon="💰" color="text-emerald-400" isMain />
        <KPIBox title="Omzet · Bulan ini" value="Rp 45.230.000" detail="Beban Rp 12.000.000 ↗" icon="📈" color="text-blue-400" />
        <KPIBox title="Laba bersih · Bulan ini" value="Rp 33.230.000" detail="Margin 73% ↗" icon="✨" color="text-[#22c55e]" />
      </div>

      {/* Row 2: Piutang & Hutang */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPIBox title="Total piutang" value="Rp 8.500.000" detail="Usaha Rp 8.500.000 · 2 invoice terlambat" icon="📄" color="text-orange-400" />
        <KPIBox title="Total hutang" value="Rp 15.000.000" detail="Pemasok Rp 15.000.000 · 0 jatuh tempo" icon="📝" color="text-red-400" />
        <KPIBox title="Proyeksi kas 3 bulan" value="Rp 210.000.000" detail="Rata-rata bergerak 3 bulan" icon="📊" color="text-[#22c55e]" />
      </div>

      {/* Row 3: Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartPlaceholder 
          title="Pendapatan, beban & proyeksi" 
          subtitle="Garis penuh = aktual (bulan ini s.d. hari ini), putus-putus = proyeksi." 
        />
        <ChartPlaceholder 
          title="Arus kas bulanan" 
          subtitle="Kas masuk vs keluar dari seluruh akun kas & bank, dan saldo akhir bulan." 
        />
      </div>

      {/* Row 4: Tables Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TablePlaceholder title="Pelanggan terbesar · Bulan ini" />
        <TablePlaceholder title="Invoice lewat jatuh tempo" />
      </div>
    </div>
  );
}

function KPIBox({ title, value, detail, icon, color, isMain }: { title: string; value: string; detail: string; icon: string; color?: string; isMain?: boolean }) {
  return (
    <div className={`bg-[#0f0f0f] border ${isMain ? 'border-emerald-500/30 glow-accent' : 'border-[#1a1a1a]'} p-6 rounded-2xl relative overflow-hidden group hover:border-[#22c55e]/50 transition-all duration-300`}>
      {isMain && <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl -mr-16 -mt-16"></div>}
      <div className="flex justify-between items-start mb-6">
        <div className="text-[10px] text-gray-500 font-black uppercase tracking-[0.2em]">{title}</div>
        <div className="text-xl opacity-30 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300">{icon}</div>
      </div>
      <div className={`text-3xl font-black tracking-tighter mb-2 ${color || 'text-white'}`}>{value}</div>
      <div className="text-[10px] text-gray-500 font-medium flex items-center gap-2">
        <span className="w-1 h-1 bg-[#22c55e] rounded-full animate-pulse"></span>
        {detail}
      </div>
    </div>
  );
}

function ChartPlaceholder({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="bg-[#0f0f0f] border border-[#1a1a1a] p-6 rounded-2xl min-h-[300px] flex flex-col">
      <h3 className="font-bold text-sm mb-1">{title}</h3>
      <p className="text-[10px] text-gray-500 mb-6">{subtitle}</p>
      <div className="flex-1 border border-dashed border-[#222] rounded-xl flex items-center justify-center text-xs text-gray-600">
        Chart akan muncul di sini saat ada data transaksi
      </div>
    </div>
  );
}

function TablePlaceholder({ title }: { title: string }) {
  const isInvoice = title.includes('Invoice');
  const mockData = isInvoice ? [
    { target: 'Agres.id Semarang', amount: 'Rp 2.500.000', status: 'Terlambat 5 Hari' },
    { target: 'Customer Retail A', amount: 'Rp 1.200.000', status: 'Jatuh Tempo Besok' },
  ] : [
    { target: 'Agres.id Pusat', amount: 'Rp 15.200.000', sales: 42 },
    { target: 'Toko Seberang', amount: 'Rp 8.450.000', sales: 18 },
  ];

  return (
    <div className="bg-[#0f0f0f] border border-[#1a1a1a] p-6 rounded-2xl min-h-[250px] flex flex-col">
      <h3 className="font-bold text-sm mb-6 uppercase tracking-widest text-gray-400">{title}</h3>
      <div className="space-y-4">
        {mockData.map((item, i) => (
          <div key={i} className="flex justify-between items-center py-2 border-b border-[#1a1a1a] last:border-0">
            <div>
              <div className="text-sm font-bold">{item.target}</div>
              <div className="text-[10px] text-gray-500">{(item as any).status || `${(item as any).sales} Transaksi`}</div>
            </div>
            <div className="text-sm font-mono font-bold text-[#22c55e]">{item.amount}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
