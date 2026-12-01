/**
 * Seeds the taxonomy (ages, activities, sections, skills), the accounts from .env,
 * a small starter set of generated sheets (3 per section) and the billing data
 * (plans, premium flags, packs, example supplies) and the Hindi starter pack.
 *
 *   npm run db:seed                         # safe to re-run; never deletes generated sheets
 *   npm run generate:bulk -- --all          # the full ~1,000-sheet library
 */
import "dotenv/config";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { storage } from "@/lib/storage";
import { ensureTaxonomy } from "@/lib/generators/taxonomy";
import { GENERATORS } from "@/lib/generators";
import { createJob, processNextBatch } from "@/lib/generation/runner";
import { seedBilling } from "./seed-billing";
import { seedHindi } from "./seed-hindi";

/** Accounts come from .env (SEED_*), so credentials never live in the code. */
function seedAccount(prefix: string, name: string, role: "ADMIN" | "TEACHER" | "PARENT") {
  const email = process.env[`SEED_${prefix}_EMAIL`]?.trim().toLowerCase();
  const password = process.env[`SEED_${prefix}_PASSWORD`];
  if (!email || !password) return null;
  if (password.length < 8) throw new Error(`SEED_${prefix}_PASSWORD must be at least 8 characters`);
  return { email, password, name, role };
}

const SEED_USERS = [
  seedAccount("ADMIN", "Admin", "ADMIN"),
  seedAccount("DEMO", "Demo Teacher", "TEACHER"),
  seedAccount("USER", "Test Parent", "PARENT"),
].filter((u) => u !== null);

async function starterSheets(adminId: string | null) {
  console.log("Starter sheets (3 per section, skipping any that already exist)…");
  const { job } = await createJob(
    { sections: GENERATORS.map((g) => g.section), ageGroups: [], themes: [], countPerSection: 3, publish: true },
    adminId,
  );
  let current = job;
  while (current.status === "QUEUED" || current.status === "RUNNING") {
    const { job: next } = await processNextBatch(job.id);
    if (!next) break;
    current = next;
  }
  console.log(`  ${current.created} created, ${current.skipped} skipped, ${current.failed} failed.`);
}

async function main() {
  console.log("Taxonomy (ages, activities, sections, skills)…");
  await ensureTaxonomy(db);

  console.log("Accounts from .env…");
  let adminId: string | null = null;
  for (const { password, ...u } of SEED_USERS) {
    const passwordHash = await hashPassword(password);
    const user = await db.user.upsert({
      where: { email: u.email },
      update: { role: u.role, name: u.name, passwordHash, emailVerified: new Date(), adultConfirmedAt: new Date() },
      create: { ...u, passwordHash, emailVerified: new Date(), adultConfirmedAt: new Date(), region: "IN", paperSize: "A4" },
    });
    if (u.role === "ADMIN") adminId = user.id;
  }
  if (!adminId) console.warn("  ⚠ No SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env: no admin account created.");

  // Sheets from the first version of the seed had no section; the generators replace them.
  const legacy = await db.worksheet.findMany({
    where: { sectionId: null, source: "TEMPLATE" },
    select: { id: true, previewImageKey: true, files: { select: { fileKey: true } } },
  });
  if (legacy.length) {
    console.log(`Removing ${legacy.length} sheets from the old seed…`);
    for (const w of legacy) for (const key of [w.previewImageKey, ...w.files.map((f) => f.fileKey)]) await storage.delete(key).catch(() => {});
    await db.worksheet.deleteMany({ where: { id: { in: legacy.map((w) => w.id) } } });
  }

  if (process.env.SEED_SKIP_SHEETS !== "true") await starterSheets(adminId);
  await seedBilling(adminId);
  await seedHindi();

  console.log(`\nDone. Accounts (passwords are in .env):`);
  for (const u of SEED_USERS) console.log(`  ${u.role.padEnd(7)} ${u.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
