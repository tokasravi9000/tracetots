import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountTabs, AccountTabsActive } from "@/components/account/account-tabs";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-[2.1rem] leading-[1.45]">
        <span className="ruled ruled-inline">My account</span>
      </h1>
      <div className="mt-4">
        <Suspense fallback={<AccountTabs />}>
          <AccountTabsActive />
        </Suspense>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}
