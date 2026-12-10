import { Suspense } from "react";
import { AppShell, ShellSkeleton } from "@/components/AppShell";

// Everything inside reads the URL and the signed-in user on the client,
// so the shell streams in after a static skeleton.
export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
