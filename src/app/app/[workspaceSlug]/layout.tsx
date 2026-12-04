import Sidebar from '@/components/layout/Sidebar';
import AuthGate from '@/components/auth/AuthGate';
import '@/app/print.css';

export default function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { workspaceSlug: string };
}) {
  return (
    <AuthGate workspaceSlug={params.workspaceSlug}>
      <div className="min-h-screen md:flex">
        <div className="no-print store-rail">
          <Sidebar workspaceSlug={params.workspaceSlug} />
        </div>
        <main className="min-w-0 flex-1 p-4 sm:p-7 lg:p-12">{children}</main>
      </div>
    </AuthGate>
  );
}
