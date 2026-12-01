import type { Metadata } from "next";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Questions, ideas for new worksheets or something not working? Send TraceTots a message.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <Container className="max-w-2xl">
      <PageIntro
        title="Contact us"
        intro="Questions, ideas for new sheets, or something not working? We’d love to hear from you."
        crumbs={[{ href: "/", label: "Home" }]}
      />
      <div className="paper p-5 sm:p-8">
        <ContactForm />
      </div>
    </Container>
  );
}
