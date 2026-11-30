
import React from 'react';
import Sidebar from '@/components/layout/Sidebar';
import '@/app/print.css';

export default function WorkspaceLayout({
  children,
  params: { workspaceSlug }
}: {
  children: React.ReactNode;
  params: { workspaceSlug: string };
}) {
  return (
    <div className="flex h-screen bg-black text-white font-sans overflow-hidden">
      <Sidebar workspaceSlug={workspaceSlug} />
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Top Bar Dashboard Look */}
        <header className="h-16 border-b border-[#1a1a1a] flex items-center justify-between px-8 bg-black/50 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <span className="text-gray-400">/</span>
            <span className="font-medium">{workspaceSlug}</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="relative">
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              <span className="text-xl">🔔</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-[#111] border border-[#222] rounded-full text-xs">
              <span className="w-2 h-2 bg-[#22c55e] rounded-full animate-pulse"></span>
              Mode Cepat
            </div>
            <div className="w-8 h-8 bg-[#22c55e] rounded-full flex items-center justify-center font-bold text-black text-xs">
              Q
            </div>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
