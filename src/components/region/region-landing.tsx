import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { REGIONS, AGE_GROUPS, type AgeGroup, type RegionCode } from "@/config/regions";
import { regionAlternates, spell } from "@/lib/region";
import { getTaxonomy } from "@/lib/worksheets/queries";
import { Flag } from "./flag";
import { UseRegionButton } from "./use-region-button";
import { RegionPrices } from "./region-prices";

const AGES: AgeGroup[] = ["AGE_3_4", "AGE_4_5", "AGE_5_6"];
const gradeList = (code: RegionCode) => {
  const g = AGES.map((a) => REGIONS[code].grades[a]);
  return `${g.slice(0, -1).join(", ")} and ${g.at(-1)}`;
};

export function regionLandingMetadata(code: RegionCode): Metadata {
  const r = REGIONS[code];
  return {
    title: spell(`Printable worksheets for ${gradeList(code)} – ${r.name}`, code),
    description: spell(
      `Free printable tracing, colouring and maths worksheets for ${gradeList(code)} (ages 3–6). ${r.paper === "LETTER" ? "US Letter" : "A4"} PDFs, prices in ${r.currency}.`,
      code,
    ),
    alternates: { canonical: `/${code}`, languages: regionAlternates() },
  };
}

/** Region landing page (/uk, /us, /eu, /in). Static: the region comes from the URL. */
export async function RegionLanding({ code }: { code: RegionCode }) {
  const r = REGIONS[code];
  const s = (t: string) => spell(t, code);
  const { categories } = await getTaxonomy();
  return (
    <Container>
      <PageIntro
        title={s(`Worksheets for ${gradeList(code)}`)}
        intro={
          <p>
            {s(
              `Printable tracing, colouring and maths sheets for children aged 3 to 6, with ${r.name === "Europe" ? "European" : "local"} class names, ${r.paper === "LETTER" ? "US Letter" : "A4"} paper and prices in ${r.currency}.`,
            )}
          </p>
        }
      />
      <div className="paper mb-8 flex flex-wrap items-center gap-3 p-4">
        <Flag code={code} className="h-6 w-9" />
        <p className="flex-1">
          <strong>{r.name}</strong>: {r.paper === "LETTER" ? "US Letter" : "A4"} paper by default (you can pick the other size on every sheet),{" "}
          {r.spelling === "en-US" ? "American spelling" : "British spelling"}, prices in {r.currency}.
        </p>
        <UseRegionButton code={code} />
      </div>

      <h2 className="text-[1.6rem]">By class</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {AGES.map((a) => (
          <li key={a}>
            <Link href={`/age/${AGE_GROUPS[a].slug}`} className="paper hover:border-crayon flex h-full flex-col gap-1 p-5">
              <span className="font-display text-[1.6rem] font-bold">{r.grades[a]}</span>
              <span className="text-pencil">
                Age {AGE_GROUPS[a].min}–{AGE_GROUPS[a].max}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-[1.6rem]">By activity</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {categories.map((c) => (
          <li key={c.slug}>
            <Link href={`/worksheets/${c.slug}`} className="paper hover:border-crayon block p-4">
              <span className="font-semibold">{s(c.name)}</span>
              <span className="text-pencil block text-[0.95rem]">{s(c.description)}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-[1.6rem]">Premium in {r.currency}</h2>
      <Suspense fallback={<p className="text-pencil mt-2">Loading prices…</p>}>
        <RegionPrices code={code} />
      </Suspense>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/worksheets">Browse worksheets</ButtonLink>
        <ButtonLink href="/pricing" variant="secondary">
          Plans and prices
        </ButtonLink>
      </div>
    </Container>
  );
}
