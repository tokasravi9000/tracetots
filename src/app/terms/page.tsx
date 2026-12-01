import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/layout/prose-page";

export const metadata: Metadata = { title: "Terms of use", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <ProsePage title="Terms of use" updated="18 November 2026" draft>
      <p>These terms explain how you can use TraceTots. By using the site you agree to them.</p>

      <h2>Who can use TraceTots</h2>
      <p>
        Accounts are for adults (18 or older), such as parents, carers and teachers. Children can use the printed
        sheets, but not the website account.
      </p>

      <h2>What you can do with the sheets</h2>
      <ul>
        <li>Print as many copies as you need for your own children, your class or your play school.</li>
        <li>Share a link to a sheet on TraceTots.</li>
      </ul>
      <h2>What you can’t do</h2>
      <ul>
        <li>Sell the sheets, or include them in something you sell.</li>
        <li>Upload the PDFs or previews to other websites, apps or file-sharing services.</li>
        <li>Remove the TraceTots name from the sheets.</li>
        <li>Download sheets automatically (scripts, bots) or try to get around download limits.</li>
      </ul>

      <h2>Your account</h2>
      <p>
        Keep your password private. You can delete your account at any time in{" "}
        <Link href="/account/settings">your settings</Link>. We may close accounts that break these terms.
      </p>

      <h2>No guarantees</h2>
      <p>
        We work hard to make good sheets, but we provide TraceTots “as is”. We can change or remove sheets and features
        at any time. Always supervise young children with pencils, crayons and scissors.
      </p>

      <h2>Changes</h2>
      <p>
        If we change these terms, we’ll update the date at the top. Questions? Please{" "}
        <Link href="/contact">contact us</Link>.
      </p>
    </ProsePage>
  );
}
