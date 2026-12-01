import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTabs, AdminTabsActive } from "@/components/admin/admin-tabs";
import { getCurrentUser } from "@/lib/auth/dal";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · TraceTots" },
  robots: { index: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="font-display text-pencil text-[1.1rem] font-semibold">TraceTots admin</p>
      <div className="mt-3">
        <Suspense fallback={<AdminTabs />}>
          <TabsWithCount />
        </Suspense>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}

async function TabsWithCount() {
  const user = await getCurrentUser();
  const pending = user?.role === "ADMIN" ? await db.worksheet.count({ where: { status: "PENDING_REVIEW" } }) : 0;
  return <AdminTabsActive pending={pending} />;
}
