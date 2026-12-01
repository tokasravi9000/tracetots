import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { FaqList } from "@/components/home/faq-list";
import { FAQ } from "@/lib/content/faq";

export const metadata: Metadata = {
  title: "Questions and answers",
  description: "Answers about TraceTots worksheets: ages, paper sizes, privacy and using sheets in class.",
  alternates: { canonical: "/faq" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function FaqPage() {
  return (
    <Container className="max-w-3xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <PageIntro title="Questions and answers" crumbs={[{ href: "/", label: "Home" }]} />
      <FaqList />
      <p className="text-pencil mt-8">
        Still wondering about something?{" "}
        <Link href="/contact" className="text-crayon font-semibold underline underline-offset-2">
          Ask us
        </Link>
        .
      </p>
    </Container>
  );
}
