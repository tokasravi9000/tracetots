/**
 * Fake users and downloads for trying the admin reports (/admin/reports) locally.
 *
 *   npm run reports:seed                 300 fake users over the last year, with downloads
 *   npm run reports:seed -- --users=1000 more users
 *   npm run reports:seed -- --clear      remove every fake user and their downloads
 *
 * Fake accounts are adults with emails at reports-seed.test (a reserved domain that never
 * receives mail) and no password, so nobody can sign in as them. Running it again first
 * clears the previous fake data. Worksheet.downloadCount is raised for the fake downloads and
 * lowered again on --clear. Refuses to run unless APP_URL is localhost (use --force to override).
 */
import "dotenv/config";
import { db } from "@/lib/db";

const DOMAIN = "reports-seed.test";
const DAY = 86_400_000;
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];

// Small seeded random generator: the same run gives the same data.
let state = 20261203;
const rand = () => (state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const pickWeighted = <T>(items: [T, number][]) => {
  let r = rand() * items.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of items) if ((r -= w) < 0) return v;
  return items[0]![0];
};

const FIRST = [
  "Asha",
  "Ben",
  "Chloe",
  "Dev",
  "Emma",
  "Farah",
  "George",
  "Hannah",
  "Isha",
  "Jack",
  "Kavya",
  "Liam",
  "Maya",
  "Noah",
  "Olivia",
  "Priya",
  "Rahul",
  "Sara",
  "Tom",
  "Zoe",
];
const LAST = [
  "Sharma",
  "Smith",
  "Patel",
  "Jones",
  "Müller",
  "Rossi",
  "Garcia",
  "Brown",
  "Iyer",
  "Martin",
  "Kumar",
  "Taylor",
];

async function clear() {
  // Undo the downloadCount increments first, while the fake downloads still exist.
  await db.$executeRaw`
    UPDATE "Worksheet" w SET "downloadCount" = GREATEST(0, w."downloadCount" - c.n)
    FROM (SELECT d."worksheetId", count(*)::int AS n FROM "Download" d JOIN "User" u ON u."id" = d."userId"
          WHERE u."email" LIKE ${`%@${DOMAIN}`} AND d."worksheetId" IS NOT NULL GROUP BY 1) c
    WHERE w."id" = c."worksheetId"`;
  const { count } = await db.user.deleteMany({ where: { email: { endsWith: `@${DOMAIN}` } } }); // downloads cascade
  return count;
}

async function main() {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(appUrl) && !flag("force")) {
    throw new Error(`APP_URL is ${appUrl}. This adds fake users; run it only on a local database (or pass --force).`);
  }

  const removed = await clear();
  if (removed) console.log(`Removed ${removed} fake users from an earlier run.`);
  if (flag("clear")) return;

  const userCount = Math.min(20_000, Math.max(1, Number(value("users") ?? 300)));
  const sheets = await db.worksheet.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, language: true },
    orderBy: { id: "asc" },
  });
  if (!sheets.length) throw new Error("No published worksheets. Run npm run db:seed first.");
  const english = sheets.filter((s) => s.language === "en");
  const hindi = sheets.filter((s) => s.language === "hi");
  // A few sheets are popular, most get a little, some get nothing (a long tail, like real sites).
  const popular = (list: typeof sheets) => list[Math.floor(list.length * rand() ** 3)]!;

  const now = Date.now();
  const users = Array.from({ length: userCount }, (_, i) => {
    // More sign-ups recently: the site is growing.
    const createdAt = new Date(now - Math.floor(365 * DAY * rand() ** 1.8));
    const region = pickWeighted<string | null>([
      ["in", 40],
      ["us", 25],
      ["uk", 18],
      ["eu", 14],
      [null, 3],
    ]);
    const first = FIRST[Math.floor(rand() * FIRST.length)]!;
    const last = LAST[Math.floor(rand() * LAST.length)]!;
    const lastLoginAt =
      rand() < 0.9 ? new Date(createdAt.getTime() + Math.floor((now - createdAt.getTime()) * rand())) : null;
    return {
      id: `seedreport${String(i).padStart(6, "0")}`,
      name: rand() < 0.93 ? `${first} ${last}` : null,
      email: `${first.toLowerCase()}.${last.toLowerCase().replace("ü", "u")}.${i}@${DOMAIN}`,
      emailVerified: createdAt,
      adultConfirmedAt: createdAt,
      role: rand() < 0.15 ? ("TEACHER" as const) : ("PARENT" as const),
      region,
      createdAt,
      lastLoginAt,
    };
  });
  for (let i = 0; i < users.length; i += 1000) await db.user.createMany({ data: users.slice(i, i + 1000) });

  const downloads: {
    userId: string;
    worksheetId: string | null;
    kind: "LIBRARY" | "NAME_TRACING" | "COUNTING";
    paperSize: "A4" | "LETTER";
    region: string | null;
    createdAt: Date;
  }[] = [];
  for (const u of users) {
    if (rand() < 0.25) continue; // signed up, never downloaded
    const n = Math.floor(1 + 40 * rand() ** 3);
    for (let k = 0; k < n; k++) {
      const createdAt = new Date(u.createdAt.getTime() + Math.floor((now - u.createdAt.getTime()) * rand() ** 0.7));
      const kind = pickWeighted<"LIBRARY" | "NAME_TRACING" | "COUNTING">([
        ["LIBRARY", 88],
        ["NAME_TRACING", 8],
        ["COUNTING", 4],
      ]);
      const list = u.region === "in" && hindi.length && rand() < 0.35 ? hindi : english.length ? english : sheets;
      downloads.push({
        userId: u.id,
        worksheetId: kind === "LIBRARY" ? popular(list).id : null,
        kind,
        paperSize: u.region === "us" ? "LETTER" : "A4",
        region: u.region,
        createdAt,
      });
    }
  }
  for (let i = 0; i < downloads.length; i += 5000) await db.download.createMany({ data: downloads.slice(i, i + 5000) });

  await db.$executeRaw`
    UPDATE "Worksheet" w SET "downloadCount" = w."downloadCount" + c.n
    FROM (SELECT d."worksheetId", count(*)::int AS n FROM "Download" d JOIN "User" u ON u."id" = d."userId"
          WHERE u."email" LIKE ${`%@${DOMAIN}`} AND d."worksheetId" IS NOT NULL GROUP BY 1) c
    WHERE w."id" = c."worksheetId"`;

  console.log(
    `Added ${users.length} fake users and ${downloads.length} downloads. Open /admin/reports. Remove them with: npm run reports:seed -- --clear`,
  );
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
