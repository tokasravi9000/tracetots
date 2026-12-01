import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { getDownloadHistory, getSavedWorksheets } from "@/lib/worksheets/user-queries";
import { getNewToday } from "@/lib/worksheets/queries";
import { getRegion } from "@/lib/region/server";
import { regionLanguages } from "@/lib/region";
import { db } from "@/lib/db";
import { weeklyPicks } from "@/lib/billing/recommendations";
import { DownloadList } from "@/components/account/download-list";
import { SheetGrid } from "@/components/sheets/sheet-thumb";

export default function AccountDashboard() {
  return (
    <Suspense fallback={<p className="text-pencil">Loading your account…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const user = await requireUser("/account");
  const children = await db.childProfile.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, include: { grade: true } });
  const languages = regionLanguages((await getRegion()).code); // Hindi only in India
  const [downloads, saved, fresh, picks] = await Promise.all([
    getDownloadHistory(user.id, 1, 5),
    getSavedWorksheets(user.id, 4),
    getNewToday({ age: children[0]?.grade.slug, limit: 4, languages }),
    Promise.all(children.map((c) => weeklyPicks(user.id, c.id, c.grade.slug, 4, languages))),
  ]);

  return (
    <div className="flex flex-col gap-14">
      <p className="text-[1.15rem]">Hello{user.name ? `, ${user.name.split(" ")[0]}` : ""}! Here’s what’s new.</p>

      {children.length ? (
        children.map((c, i) => (
          <section key={c.id} aria-labelledby={`picks-${c.id}`}>
            <SectionHead id={`picks-${c.id}`} title={`This week for ${c.nickname || "your child"}`} href={`/age/${c.grade.slug}`} link={`All sheets for ${c.grade.name.toLowerCase()}`}>
              <span className="text-pencil">{c.grade.name} · new picks every Monday</span>
            </SectionHead>
            <SheetGrid sheets={picks[i]!} />
          </section>
        ))
      ) : (
        <section className="paper p-5">
          <p className="font-semibold">Get weekly sheet picks for your child</p>
          <p className="mt-1 text-pencil">
            Add their age group (a name is optional).{" "}
            <Link href="/account/children" className="font-semibold text-crayon underline">
              Add a child
            </Link>
          </p>
        </section>
      )}

      <section aria-labelledby="fresh">
        <SectionHead
          id="fresh"
          title={fresh.isToday ? "New today" : "Newest sheets"}
          href="/new"
          link="See all new sheets"
        >
          {children[0] ? <span className="text-pencil">For {children[0].grade.name.toLowerCase()}</span> : null}
        </SectionHead>
        {fresh.items.length ? (
          <SheetGrid sheets={fresh.items} />
        ) : (
          <p className="text-pencil">Nothing new for this age today. Check back soon!</p>
        )}
      </section>

      <section aria-labelledby="recent">
        <SectionHead id="recent" title="Recent downloads" href="/account/downloads" link="See all downloads" />
        <DownloadList items={downloads.items} />
      </section>

      <section aria-labelledby="saved">
        <SectionHead id="saved" title="Saved sheets" href="/account/saved" link="See all saved" />
        {saved.length ? (
          <SheetGrid sheets={saved} />
        ) : (
          <p className="text-pencil">Tap “Save” on any sheet to keep it here for later.</p>
        )}
      </section>
    </div>
  );
}

function SectionHead({
  id,
  title,
  href,
  link,
  children,
}: {
  id: string;
  title: string;
  href: string;
  link: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id={id} className="text-[1.6rem]">
          {title}
        </h2>
        {children}
      </div>
      <Link href={href} className="text-crayon font-semibold underline underline-offset-2">
        {link}
      </Link>
    </div>
  );
}
