import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { AcceptInvite } from "@/components/school/school-forms";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Join your school", robots: { index: false } };

export default function JoinPage({ searchParams }: PageProps<"/school/join">) {
  return (
    <AuthCard title="Join your school" intro="Your school invited you to TraceTots.">
      <Suspense>
        <Join searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Join({ searchParams }: Pick<PageProps<"/school/join">, "searchParams">) {
  const token = String((await searchParams).token ?? "");
  const user = await getCurrentUser();
  if (!user) {
    const back = encodeURIComponent(`/school/join?token=${token}`);
    return (
      <div className="flex flex-col gap-3">
        <p>Sign in, or create a free account, with the email address the invitation was sent to.</p>
        <ButtonLink href={`/login?callbackUrl=${back}`}>Sign in</ButtonLink>
        <ButtonLink href={`/register?callbackUrl=${back}`} variant="secondary">Create a free account</ButtonLink>
      </div>
    );
  }
  return <AcceptInvite token={token} />;
}
