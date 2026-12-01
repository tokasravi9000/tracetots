import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { EmailForm, PasswordForm, ProfileForm } from "@/components/account/settings-forms";
import { DeleteAccountForm } from "@/components/auth/delete-account-form";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<p className="text-pencil">Loading your settings…</p>}>
      <Settings />
    </Suspense>
  );
}

function Card({
  id,
  title,
  children,
  danger,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section
      aria-labelledby={id}
      className={danger ? "border-danger/30 bg-sheet rounded-md border-2 p-5 sm:p-7" : "paper p-5 sm:p-7"}
    >
      <h2 id={id} className="mb-4 text-[1.4rem]">
        {title}
      </h2>
      {children}
    </section>
  );
}

async function Settings() {
  const user = await requireUser("/account/settings");
  return (
    <div className="grid max-w-2xl gap-6">
      <Card id="profile" title="About you">
        <ProfileForm
          defaults={{ name: user.name ?? "", childGrade: user.childGrade?.slug ?? "", paperSize: user.paperSize }}
        />
      </Card>
      <Card id="email" title="Email">
        <EmailForm currentEmail={user.email} hasPassword={user.hasPassword} />
      </Card>
      <Card id="password" title="Password">
        {user.hasPassword ? (
          <PasswordForm />
        ) : (
          <p className="text-pencil">
            You sign in with Google. Want a password too?{" "}
            <Link href="/forgot-password" className="font-semibold text-crayon underline">
              Send me a link to set one
            </Link>
            .
          </p>
        )}
      </Card>
      <Card id="delete" title="Delete my account" danger>
        <p className="mb-4 text-pencil">
          This removes your account, child profiles, saved sheets, download history and any packs you made. It can’t be undone. Active
          subscriptions should be cancelled in Billing first.
        </p>
        <DeleteAccountForm />
      </Card>
    </div>
  );
}
