import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrowserOnly } from "@/components/ui";
import { Shell, Loading } from "@/components/dashboard/Shell";
import { Workspace } from "@/components/dashboard/Workspace";
import { currentUserId } from "@/server/auth";
import { loadSnapshot } from "@/server/data";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<Loading />}>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  );
}

async function SignedIn({ children }: { children: ReactNode }) {
  const userId = await currentUserId();
  const initial = userId ? await loadSnapshot(userId) : null;
  if (!initial) redirect("/start");
  return (
    <BrowserOnly>
      <Workspace initial={initial}>
        <Shell>{children}</Shell>
      </Workspace>
    </BrowserOnly>
  );
}
