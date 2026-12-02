import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/layout/prose-page";

export const metadata: Metadata = {
  title: "About TraceTots",
  description: "Why we make simple, calm printable worksheets for children aged 3 to 6.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ProsePage title="About TraceTots">
      <p className="text-[1.15rem]">
        TraceTots makes printable worksheets for children aged 3 to 6: tracing, colouring and counting sheets that a
        parent or teacher can find in seconds and print straight away.
      </p>
      <h2>What we believe</h2>
      <ul>
        <li>
          <strong>Calm sheets work best.</strong> Big pictures, clear lines and lots of white space. No clutter, no tiny
          text.
        </li>
        <li>
          <strong>Start where children start.</strong> Lines and curves before letters, with green dots to show where to
          begin and letters shaped the way schools teach them.
        </li>
        <li>
          <strong>Respect families.</strong> No ads and no children’s data; analytics only if you allow it. A child’s name is used only to
          draw their sheet, and is never saved.
        </li>
        <li>
          <strong>For everyone, everywhere.</strong> Every sheet comes in A4 and US Letter, and is labelled by age, so
          it works whether you call it Nursery, Pre-K or Reception.
        </li>
      </ul>
      <h2>Say hello</h2>
      <p>
        Ideas for new sheets, or something not working? <Link href="/contact">Send us a message</Link>. We read
        everything.
      </p>
    </ProsePage>
  );
}
