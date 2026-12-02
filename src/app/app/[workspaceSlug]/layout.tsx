import Sidebar from '@/components/layout/Sidebar';
import '@/app/print.css';
export default function WorkspaceLayout({children,params}:{children:React.ReactNode;params:{workspaceSlug:string}}){return <div className="min-h-screen bg-[#101714] text-[#eff5ef] md:flex"><div className="no-print"><Sidebar workspaceSlug={params.workspaceSlug}/></div><main className="min-w-0 flex-1 p-4 sm:p-7 lg:p-12">{children}</main></div>}
