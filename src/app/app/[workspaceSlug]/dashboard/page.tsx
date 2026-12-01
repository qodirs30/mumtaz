
'use client';

import React from 'react';

export default function DashboardPage() {
  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Header Section - R-05 Rhythm: Clear hierarchy */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            Ringkasan Bisnis<span className="text-emerald-500">.</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1 font-medium">Performa Agres.id Semarang hari ini</p>
        </div>
        
        <div className="flex items-center gap-2 bg-white/[0.03] border border-white/5 p-1 rounded-xl">
          {['Hari', 'Minggu', 'Bulan'].map((t) => (
            <button 
              key={t}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${t === 'Hari' ? 'bg-emerald-500 text-black' : 'text-gray-500 hover:text-gray-300'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Metrics Grid - R-05 Rhythm: 3-column on desktop, stacks on mobile */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          label="Total Penjualan" 
          value="Rp 45.230.000" 
          trend="+12.5%" 
          trendUp={true}
          description="Berdasarkan 42 transaksi"
        />
        <MetricCard 
          label="Laba Bersih" 
          value="Rp 12.450.000" 
          trend="+8.2%" 
          trendUp={true}
          description="Margin keuntungan 27.5%"
        />
        <MetricCard 
          label="Stok Menipis" 
          value="8 Produk" 
          trend="Perlu restok" 
          trendUp={false}
          description="4 kategori kritis"
          isWarning
        />
      </div>

      {/* Secondary Content - R-05 Rhythm variation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 flex flex-col min-h-[350px]">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Grafik Penjualan</h3>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">LIVE</span>
          </div>
          <div className="flex-1 flex items-center justify-center border border-dashed border-white/5 rounded-xl bg-white/[0.01]">
            <p className="text-xs text-gray-600 font-medium italic">Visualisasi data sedang disiapkan...</p>
          </div>
        </div>

        <div className="glass-card p-6 min-h-[350px]">
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-6">Transaksi Terakhir</h3>
          <div className="space-y-4">
            {[
              { id: 'TRX-001', time: '2 menit lalu', amount: 'Rp 1.250.000', status: 'Selesai' },
              { id: 'TRX-002', time: '15 menit lalu', amount: 'Rp 450.000', status: 'Selesai' },
              { id: 'TRX-003', time: '1 jam lalu', amount: 'Rp 8.900.000', status: 'Pending' },
            ].map((trx) => (
              <div key={trx.id} className="flex justify-between items-center p-3 rounded-xl hover:bg-white/[0.02] transition-colors border border-transparent hover:border-white/5">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-gray-200">{trx.id}</span>
                  <span className="text-[10px] text-gray-500 font-medium">{trx.time}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-emerald-400">{trx.amount}</div>
                  <div className={`text-[10px] font-bold uppercase tracking-tighter ${trx.status === 'Pending' ? 'text-orange-500' : 'text-gray-600'}`}>{trx.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, trend, trendUp, description, isWarning }: any) {
  return (
    <div className={`glass-card p-6 hover:border-emerald-500/20 transition-all duration-300 group ${isWarning ? 'border-orange-500/20' : ''}`}>
      <div className="flex justify-between items-start mb-4">
        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{label}</span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${isWarning ? 'bg-orange-500/10 text-orange-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
          {trend}
        </span>
      </div>
      <div className="text-3xl font-black tracking-tight mb-2 group-hover:translate-x-1 transition-transform duration-300">
        {value}
      </div>
      <p className="text-[10px] text-gray-600 font-medium flex items-center gap-1.5">
        <span className={`w-1 h-1 rounded-full ${isWarning ? 'bg-orange-500' : 'bg-emerald-500'}`}></span>
        {description}
      </p>
    </div>
  );
}

function OldKPIBox() { return null; } // Placeholder for deletion
