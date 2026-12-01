import type { Metadata } from "next";
import { ProsePage } from "@/components/layout/prose-page";

export const metadata: Metadata = { title: "Cookies" };

const COOKIES = [
  ["authjs.session-token", "Keeps you signed in.", "30 days"],
  ["authjs.csrf-token", "Protects sign-in forms from attacks.", "Until you close the browser"],
  ["authjs.callback-url", "Remembers which page to return to after signing in.", "Until you close the browser"],
  ["tt-region", "Remembers your region (UK, USA, EU or India) for prices, paper size, spelling and class names. Set from your country on your first visit, or when you use the region switcher.", "1 year"],
  ["tt-region-auto", "Notes that your region was set from your location, so it can follow your location until you pick one yourself. Removed when you choose a region.", "1 year"],
  ["tt-cookie-notice (local storage)", "Remembers that you closed the cookie notice.", "Until you clear it"],
];

export default function CookiesPage() {
  return (
    <ProsePage title="Cookies" updated="18 November 2026" draft>
      <p>
        We only use what’s needed to make the site work. There are no advertising, analytics or tracking cookies, so we
        don’t need to ask for consent.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-left">
          <thead>
            <tr className="border-edge border-b-2">
              <th scope="col" className="py-2 pr-4">
                Name
              </th>
              <th scope="col" className="py-2 pr-4">
                What it does
              </th>
              <th scope="col" className="py-2">
                How long
              </th>
            </tr>
          </thead>
          <tbody>
            {COOKIES.map(([name, what, how]) => (
              <tr key={name} className="border-edge border-b border-dashed align-top">
                <td className="py-2.5 pr-4 font-mono text-[0.9rem]">{name}</td>
                <td className="py-2.5 pr-4">{what}</td>
                <td className="py-2.5">{how}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ProsePage>
  );
}
