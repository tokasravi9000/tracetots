import Link from "next/link";
import type { Grade } from "@/lib/maths/generate";
import { MATHS_TOPICS, gradeName, type MathsTopic } from "@/config/maths-pages";

const chip = "inline-block rounded-full border border-edge bg-sheet px-3 py-1.5 font-semibold hover:border-crayon";

/** Related links under a maths page: classes for this topic, the same class in other operations, other topics. */
export function MathsRelated({ topic, grade }: { topic?: MathsTopic; grade?: Grade }) {
  const others = MATHS_TOPICS.filter((t) => t !== topic);
  const sameClass = grade ? others.filter((t) => t.grades.includes(grade)) : [];
  return (
    <div className="flex flex-col gap-6">
      {topic && topic.grades.length > 0 ? (
        <nav aria-labelledby="by-class">
          <h2 id="by-class" className="mb-3 text-[1.3rem]">{topic.h1} by class</h2>
          <ul className="flex flex-wrap gap-2">
            {topic.grades.map((g) => (
              <li key={g}>
                <Link href={`/maths/${topic.slug}/${g}`} aria-current={g === grade ? "page" : undefined} className={`${chip} ${g === grade ? "border-crayon" : ""}`}>
                  {gradeName(g)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {sameClass.length ? (
        <nav aria-labelledby="same-class">
          <h2 id="same-class" className="mb-3 text-[1.3rem]">More maths for {gradeName(grade!)}</h2>
          <ul className="flex flex-wrap gap-2">
            {sameClass.map((t) => (
              <li key={t.slug}>
                <Link href={`/maths/${t.slug}/${grade}`} className={chip}>{t.h1}</Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <nav aria-labelledby="topics">
        <h2 id="topics" className="mb-3 text-[1.3rem]">{topic ? "Other maths worksheets" : "Maths worksheets by topic"}</h2>
        <ul className="flex flex-wrap gap-2">
          {others.map((t) => (
            <li key={t.slug}>
              <Link href={`/maths/${t.slug}`} className={chip}>{t.h1}</Link>
            </li>
          ))}
          <li>
            <Link href="/worksheets/counting" className={chip}>Counting worksheets</Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}

