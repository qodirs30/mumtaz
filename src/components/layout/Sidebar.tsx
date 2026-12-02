 'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Receipt, Boxes, Truck, MessagesSquare } from 'lucide-react';
const items = [['Dashboard','dashboard',LayoutDashboard],['Kasir','kasir',Receipt],['Katalog','inventori/katalog',Boxes],['Pemasok','pemasok',Truck],['Tim AI','',MessagesSquare]] as const;
export default function Sidebar({workspaceSlug}:{workspaceSlug:string}){
 const current=usePathname(); const base='/app/'+encodeURIComponent(workspaceSlug);
 return <aside className="bg-[#142820] md:min-h-screen md:w-56"><div className="px-5 pt-5 md:pt-9"><strong className="text-2xl tracking-tight">Kasir<span className="text-emerald-300">Gue</span></strong><p className="mt-1 text-sm text-emerald-100">Workspace · {workspaceSlug}</p></div><nav aria-label="Menu workspace" className="flex gap-1 overflow-x-auto p-3 md:mt-8 md:flex-col">{items.map(([label,route,Icon])=>{const href=base+(route?'/'+route:'');return <Link key={label} href={href} aria-current={current===href?'page':undefined} className={'flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 text-sm '+(current===href?'bg-emerald-100 font-semibold text-emerald-950':'text-slate-200 hover:bg-white/10')}><Icon size={17} aria-hidden="true"/>{label}</Link>})}</nav></aside>
}
