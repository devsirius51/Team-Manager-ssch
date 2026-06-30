import { AppShell } from "@/components/layout/app-shell";
import { JobLinksProvider } from "@/modules/job-links/job-links-context";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <JobLinksProvider>
      <AppShell>{children}</AppShell>
    </JobLinksProvider>
  );
}
