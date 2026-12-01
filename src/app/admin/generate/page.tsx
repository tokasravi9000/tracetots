import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { GENERATORS } from "@/lib/generators";
import { jobSummary } from "@/lib/generation/runner";
import { GenerateForm } from "@/components/admin/generate-form";
import { JobProgress } from "@/components/admin/job-progress";

export const metadata: Metadata = { title: "Generate sheets" };

export default function GeneratePage() {
  return (
    <>
      <h1 className="text-[2rem]">Generate more sheets</h1>
      <p className="text-pencil mt-1">
        Make new sheets from the templates and the picture library. Combinations that already exist are skipped.
      </p>
      <Suspense fallback={<p className="text-pencil mt-6">Loading…</p>}>
        <Generate />
      </Suspense>
    </>
  );
}

const STATUS = { QUEUED: "Waiting", RUNNING: "Running", DONE: "Done", FAILED: "Failed" } as const;

async function Generate() {
  await requireAdmin();
  const jobs = await db.generationJob.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { createdBy: { select: { name: true, email: true } } },
  });
  const active = jobs.find((j) => j.status === "QUEUED" || j.status === "RUNNING");

  return (
    <div className="mt-6 flex flex-col gap-10">
      {active ? (
        <section aria-labelledby="active">
          <h2 id="active" className="mb-3 text-[1.4rem]">
            Job in progress
          </h2>
          <JobProgress initial={jobSummary(active)} />
        </section>
      ) : (
        <GenerateForm
          sections={GENERATORS.map((g) => ({
            section: g.section,
            name: g.name,
            nativeName: g.nativeName ?? null,
            language: g.language ?? "en",
            category: g.category,
            target: g.target,
          }))}
        />
      )}

      <section aria-labelledby="history">
        <h2 id="history" className="text-[1.4rem]">
          Job history
        </h2>
        {jobs.length ? (
          <div className="border-edge bg-sheet mt-3 overflow-x-auto rounded-md border">
            <table className="w-full min-w-[44rem] text-left text-[0.95rem] tabular-nums">
              <thead>
                <tr className="border-edge border-b-2">
                  <th scope="col" className="p-3">
                    Started
                  </th>
                  <th scope="col" className="p-3">
                    Sections
                  </th>
                  <th scope="col" className="p-3">
                    Status
                  </th>
                  <th scope="col" className="p-3 text-right">
                    Created
                  </th>
                  <th scope="col" className="p-3 text-right">
                    Skipped
                  </th>
                  <th scope="col" className="p-3 text-right">
                    Failed
                  </th>
                  <th scope="col" className="p-3">
                    Result
                  </th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id} className="border-edge border-b border-dashed align-top">
                    <td className="p-3">
                      {j.createdAt.toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      <span className="text-pencil block text-[0.85rem]">{j.createdBy?.name ?? "CLI"}</span>
                    </td>
                    <td className="p-3">
                      {j.sections.length === GENERATORS.length
                        ? "All sections"
                        : j.sections.length <= 2
                          ? j.sections.join(", ")
                          : `${j.sections.length} sections`}
                    </td>
                    <td className="p-3">
                      {STATUS[j.status]} {j.status !== "DONE" && j.total ? `(${j.progress}/${j.total})` : ""}
                      <span className="text-pencil block text-[0.85rem]">{j.publish ? "Published" : "To review"}</span>
                    </td>
                    <td className="text-success p-3 text-right font-semibold">{j.created}</td>
                    <td className="p-3 text-right">{j.skipped}</td>
                    <td className={`p-3 text-right ${j.failed ? "text-danger font-semibold" : ""}`}>{j.failed}</td>
                    <td className="p-3">
                      {j.created ? (
                        <Link href={`/admin/worksheets?job=${j.id}`} className="text-crayon font-semibold underline">
                          View sheets
                        </Link>
                      ) : (
                        <span className="text-pencil">Nothing new</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-pencil mt-3">No jobs yet.</p>
        )}
      </section>
    </div>
  );
}
