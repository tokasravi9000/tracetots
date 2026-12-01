"use server";

import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth/dal";
import { sendEmail } from "@/lib/email/send";
import { billingEmails } from "@/lib/email/templates-billing";
import { checkLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { storage } from "@/lib/storage";
import { imageInfo } from "@/lib/sheets/preview";
import { LIMITS } from "@/config/pricing";

type R = { ok: boolean; message?: string; schoolId?: string };
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const flat = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form.";

const schoolSchema = z.object({
  name: z.string().trim().min(2, "Add your school’s name.").max(80),
  billingName: z.string().trim().max(120).optional().or(z.literal("")),
  billingEmail: z.string().trim().email("Add a valid billing email.").max(254).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  country: z.string().trim().max(60).optional().or(z.literal("")),
  taxId: z.string().trim().max(40).optional().or(z.literal("")),
  showInFooter: z.boolean().optional(),
});

async function ownedSchool(userId: string) {
  return db.schoolMember.findFirst({ where: { userId, role: "OWNER" }, include: { school: true } });
}

/** Step 1 of buying School: the buyer creates the school and becomes its owner. */
export async function createSchoolAction(input: unknown): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first." };
  const parsed = schoolSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: flat(parsed.error) };
  const existing = await ownedSchool(user.id);
  if (existing) {
    await db.school.update({ where: { id: existing.schoolId }, data: { ...parsed.data, billingName: parsed.data.billingName || null } });
    return { ok: true, schoolId: existing.schoolId };
  }
  const school = await db.school.create({
    data: {
      ...parsed.data,
      seats: LIMITS.schoolSeats,
      members: { create: { userId: user.id, email: user.email, role: "OWNER", status: "ACTIVE" } },
    },
  });
  return { ok: true, schoolId: school.id };
}

export async function updateSchoolAction(input: unknown): Promise<R> {
  const user = await getCurrentUser();
  const own = user ? await ownedSchool(user.id) : null;
  if (!own) return { ok: false, message: "Only the school’s owner can do that." };
  const parsed = schoolSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: flat(parsed.error) };
  await db.school.update({ where: { id: own.schoolId }, data: parsed.data });
  return { ok: true, message: "Saved." };
}

export async function uploadSchoolLogoAction(form: FormData): Promise<R> {
  const user = await getCurrentUser();
  const own = user ? await ownedSchool(user.id) : null;
  if (!own) return { ok: false, message: "Only the school’s owner can do that." };
  const file = form.get("logo");
  if (form.get("remove") === "1") {
    if (own.school.logoKey) await storage.delete(own.school.logoKey).catch(() => {});
    await db.school.update({ where: { id: own.schoolId }, data: { logoKey: null } });
    return { ok: true, message: "Logo removed." };
  }
  if (!(file instanceof File) || !file.size) return { ok: false, message: "Choose an image." };
  if (file.size > 1024 * 1024) return { ok: false, message: "The logo must be under 1 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = imageInfo(bytes);
  if (!info) return { ok: false, message: "Use a PNG, JPG or WebP image." };
  const key = `schools/${own.schoolId}/logo.${info.mime.split("/")[1]}`;
  await storage.put(key, bytes, { contentType: info.mime });
  await db.school.update({ where: { id: own.schoolId }, data: { logoKey: key } });
  return { ok: true, message: "Logo saved." };
}

export async function inviteTeacherAction(email: unknown): Promise<R> {
  const user = await getCurrentUser();
  const own = user ? await ownedSchool(user.id) : null;
  if (!own || !user) return { ok: false, message: "Only the school’s owner can invite teachers." };
  const parsed = z.string().trim().toLowerCase().email().max(254).safeParse(email);
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  if (!(await checkLimit("accountChange", user.id)).ok) return { ok: false, message: "Too many invitations at once. Please wait a little." };
  const used = await db.schoolMember.count({ where: { schoolId: own.schoolId } });
  const already = await db.schoolMember.findUnique({ where: { schoolId_email: { schoolId: own.schoolId, email: parsed.data } } });
  if (!already && used >= own.school.seats) return { ok: false, message: `All ${own.school.seats} teacher places are used. Remove someone first.` };
  if (already?.status === "ACTIVE") return { ok: false, message: "That teacher has already joined." };
  const token = randomBytes(24).toString("base64url");
  await db.schoolMember.upsert({
    where: { schoolId_email: { schoolId: own.schoolId, email: parsed.data } },
    update: { inviteTokenHash: sha(token), status: "INVITED" },
    create: { schoolId: own.schoolId, email: parsed.data, role: "TEACHER", status: "INVITED", inviteTokenHash: sha(token) },
  });
  await sendEmail(billingEmails.schoolInvite(parsed.data, own.school.name, new URL(`/school/join?token=${token}`, env.APP_URL).toString()));
  return { ok: true, message: `Invitation sent to ${parsed.data}.` };
}

export async function removeMemberAction(memberId: unknown): Promise<R> {
  const user = await getCurrentUser();
  const own = user ? await ownedSchool(user.id) : null;
  if (!own || typeof memberId !== "string") return { ok: false, message: "Only the school’s owner can do that." };
  await db.schoolMember.deleteMany({ where: { id: memberId, schoolId: own.schoolId, role: "TEACHER" } });
  return { ok: true };
}

export async function acceptInviteAction(token: unknown): Promise<R> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first." };
  if (typeof token !== "string" || token.length < 20) return { ok: false, message: "This invitation link isn’t complete." };
  const member = await db.schoolMember.findUnique({ where: { inviteTokenHash: sha(token) }, include: { school: true } });
  if (!member) return { ok: false, message: "This invitation has expired or was already used." };
  if (member.email !== user.email) return { ok: false, message: `This invitation is for ${member.email}. Please sign in with that email.` };
  await db.schoolMember.update({ where: { id: member.id }, data: { userId: user.id, status: "ACTIVE", inviteTokenHash: null } });
  return { ok: true, message: `You’ve joined ${member.school.name}.` };
}

const invoiceSchema = z.object({
  schoolName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  country: z.string().trim().min(2).max(60),
  address: z.string().trim().min(5).max(400),
  taxId: z.string().trim().max(40).optional().or(z.literal("")),
  teachers: z.coerce.number().int().min(1).max(500),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot
});

export async function requestInvoiceAction(input: unknown): Promise<R> {
  const parsed = invoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: flat(parsed.error) };
  if (parsed.data.website) return { ok: true };
  if (!(await checkLimit("contact", await getClientIp())).ok) return { ok: false, message: "Please try again in an hour." };
  const { website: _w, ...d } = parsed.data;
  void _w;
  const req = await db.invoiceRequest.create({ data: { ...d, phone: d.phone || null, taxId: d.taxId || null, notes: d.notes || null } });
  const to = env.BILLING_ADMIN_EMAIL ?? env.CONTACT_EMAIL;
  if (to) {
    await sendEmail({ ...billingEmails.invoiceRequest(to, [`${d.schoolName} (${d.country}), ${d.teachers} teachers`, `Contact: ${d.contactName} <${d.email}> ${d.phone ?? ""}`, `Address: ${d.address}`, d.taxId ? `Tax ID: ${d.taxId}` : "", d.notes ?? ""].filter(Boolean)), replyTo: d.email });
  }
  return { ok: true, message: `Thank you! We’ll email an invoice to ${d.email} within two working days. Reference: ${req.id.slice(-6).toUpperCase()}.` };
}
