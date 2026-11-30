
import React from 'react';

export default function Sidebar({ workspaceSlug }: { workspaceSlug: string }) {
  return (
    <aside className="w-64 bg-[#050505] border-r border-[#1a1a1a] flex flex-col h-screen text-white relative z-20">
      {/* Background Glow */}
      <div className="absolute top-0 left-0 w-full h-32 bg-emerald-500/5 blur-3xl -z-10"></div>
      
      {/* Logo */}
      <div className="p-8 flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-emerald-600 grid grid-cols-2 gap-0.5 p-1 rounded-lg shadow-[0_0_15px_rgba(34,197,94,0.3)]">
          <div className="bg-black/40 rounded-sm"></div>
          <div className="bg-black/10 rounded-sm"></div>
          <div className="bg-black/10 rounded-sm"></div>
          <div className="bg-black/40 rounded-sm"></div>
        </div>
        <span className="font-black text-xl tracking-tighter">KASIRGUE<span className="text-emerald-500">.</span></span>
      </div>

      {/* Tim AI Card */}
      <div className="px-6 mb-8">
        <div className="bg-gradient-to-b from-[#111] to-[#0a0a0a] p-4 rounded-2xl border border-white/5 flex items-center justify-between cursor-pointer hover:border-emerald-500/30 transition-all group shadow-xl">
          <div className="flex flex-col">
            <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest mb-1">Status AI</span>
            <span className="text-xs font-bold text-gray-200 group-hover:text-white">6 Tim Aktif</span>
          </div>
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-6 overflow-y-auto custom-scrollbar">
        <div>
          <NavItem label="Dashboard" icon="󰇄" active />
        </div>
        
        <NavGroup label="Transaksi Utama" isOpen>
          <NavItem label="Kasir (POS)" icon="󰏲" href={`/app/${workspaceSlug}/kasir`} />
          <NavItem label="Pesanan" icon="󰘙" />
          <NavItem label="Riwayat" icon="󰦝" />
        </NavGroup>

        <NavGroup label="Manajemen" isOpen>
          <NavItem label="Katalog Produk" icon="󰓗" href={`/app/${workspaceSlug}/inventori/katalog`} />
          <NavItem label="Stok Barang" icon="󰱫" />
          <NavItem label="Pelanggan" icon="󰐊" />
        </NavGroup>

        <NavGroup label="Laporan & Keuangan">
          <NavItem label="Arus Kas" icon="󰜗" />
          <NavItem label="Laba Rugi" icon="󰆤" />
        </NavGroup>
      </nav>

      {/* User Info */}
      <div className="p-6 mt-auto">
        <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-2xl cursor-pointer hover:bg-white/10 transition-all">
          <div className="w-10 h-10 bg-gradient-to-tr from-emerald-500 to-cyan-500 rounded-xl flex items-center justify-center font-black text-black shadow-lg">
            {workspaceSlug.substring(0, 2).toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-black text-white truncate uppercase">{workspaceSlug}</span>
            <span className="text-[10px] text-gray-500 font-bold truncate">Premium Plan</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

function NavItem({ label, icon, active, href }: { label: string; icon?: string; active?: boolean; href?: string }) {
  return (
    <a 
      href={href || '#'} 
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
        active ? 'bg-[#22c55e]/10 text-[#22c55e]' : 'text-gray-400 hover:text-white hover:bg-[#111]'
      }`}
    >
      {icon && <span>{icon}</span>}
      <span>{label}</span>
    </a>
  );
}

function NavGroup({ label, children, isOpen }: { label: string; children: React.ReactNode; isOpen?: boolean }) {
  return (
    <div className="py-2">
      <div className="px-3 text-[10px] uppercase tracking-wider text-gray-600 font-bold mb-1 flex justify-between items-center cursor-pointer">
        {label}
        <span>{isOpen ? '↓' : '→'}</span>
      </div>
      {isOpen && <div className="space-y-1">{children}</div>}
    </div>
  );
}
