import { Suspense } from "react";

export default function ExtensionHandoffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-content-muted">Loading…</p>}>
      {children}
    </Suspense>
  );
}
