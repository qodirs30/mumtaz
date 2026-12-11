import DashboardAnalytics from './DashboardAnalytics';

export const metadata = { title: 'Dashboard' };

export default function DashboardPage({ params }: { params: { workspaceSlug: string } }) {
  return <DashboardAnalytics workspaceSlug={params.workspaceSlug} />;
}
