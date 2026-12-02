import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/layout/prose-page";

export const metadata: Metadata = { title: "Privacy notice" };

// Plain-English draft: have it reviewed, then set LEGAL_REVIEWED=true. Replace the contact address.
const CONTACT = "privacy@tracetots.example";

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy notice" updated="18 November 2026" draft>
      <p>
        TraceTots is for parents and teachers. We collect as little as we can, we never sell your data, and we don’t use
        advertising. With your permission we use Google Analytics to count visits.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your name, email address and whether you’re a parent or teacher.</li>
        <li>Your password, stored only as a secure one-way hash. We can’t read it.</li>
        <li>If you sign in with Google: your name, email and profile picture from Google.</li>
        <li>
          Your country (guessed from your browser language) so we can show local class names and the right paper size.
        </li>
        <li>The sheets you download and save, so you can find them again.</li>
        <li>
          Child profiles, if you add them: an age group (for example “Age 4–5”) and, only if you choose, a first name or
          nickname. They are only used to suggest sheets and are only shown to you. You can delete them at any time.
        </li>
        <li>
          If you pay: your plan, what you bought, and payment records (amount, date, status). Card, UPI and bank details
          are handled by Stripe or Razorpay and never reach us.
        </li>
        <li>For schools: the school’s name, billing details, logo and the email addresses of invited teachers.</li>
        <li>Your IP address, kept for up to one hour to stop abuse (for example, too many sign-in attempts).</li>
      </ul>

      <h2>Children’s information</h2>
      <p>
        Accounts are for adults only. We don’t collect information about children. When you type a child’s first name
        into the sheet maker, we use it only to draw the sheet. We don’t save it, log it or send it anywhere else.
      </p>

      <h2>Who helps us run TraceTots</h2>
      <ul>
        <li>Our hosting and database provider, which stores your account.</li>
        <li>Resend, which sends our emails (sign-up and password reset).</li>
        <li>Cloudflare or Amazon Web Services, which store the worksheet files.</li>
        <li>Google, only if you choose to sign in with Google.</li>
        <li>Stripe (payments in pounds, US dollars and euros) and Razorpay (payments in rupees), only if you buy something. Stripe tells us your billing country so we can charge the right local price.</li>
      </ul>

      <h2>Class lists</h2>
      <p>
        Teachers can paste a class list to make name tracing sheets. The names are used only to draw the PDF and are not
        saved or logged.
      </p>

      <h2>Shopping links</h2>
      <p>
        Some pages link to supplies in other shops. We may earn a small commission. These are plain links: no tracking
        scripts or cookies from those shops are put on our pages.
      </p>

      <h2>Messages you send us</h2>
      <p>
        If you use the contact form, we receive your message by email so we can reply. We don’t store it on the website.
      </p>

      <h2>How long we keep it</h2>
      <p>We keep your account until you delete it. Sign-up and password links expire after 24 hours and 1 hour.</p>

      <h2>Your rights</h2>
      <p>
        You can see, correct or delete your information. You can delete your account at any time from{" "}
        <Link href="/account">My account</Link>. This removes everything we hold about you. For a copy of your data,
        email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. You can also complain to your local data protection
        authority.
      </p>

      <h2>Cookies</h2>
      <p>
        We use cookies that keep you signed in and, only if you allow it, Google Analytics cookies. Read the{" "}
        <Link href="/cookies">cookie notice</Link>.
      </p>
    </ProsePage>
  );
}
