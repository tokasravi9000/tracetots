"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  acceptInviteAction,
  createSchoolAction,
  inviteTeacherAction,
  removeMemberAction,
  requestInvoiceAction,
  updateSchoolAction,
  uploadSchoolLogoAction,
} from "@/lib/school/actions";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import type { Currency } from "@/config/pricing";

const input = "min-h-12 rounded-lg border-2 border-edge bg-sheet px-3";
const val = (f: FormData, k: string) => String(f.get(k) ?? "");
type Result = { ok: boolean; message?: string };

function Msg({ m }: { m?: Result }) {
  return m?.message ? <Alert tone={m.ok ? "success" : "error"}>{m.message}</Alert> : null;
}

function TextField({ name, label, defaultValue, type = "text", required }: { name: string; label: string; defaultValue?: string | null; type?: string; required?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-semibold">
        {label}
        {required ? null : <span className="font-normal text-pencil"> (optional)</span>}
      </span>
      <input name={name} type={type} defaultValue={defaultValue ?? ""} required={required} className={input} />
    </label>
  );
}

/** Step 1 of buying School: school details, then checkout. */
export function BuySchool({ currency, existing }: { currency: Currency; existing?: { id: string; name: string } | null }) {
  const [schoolId, setSchoolId] = useState(existing?.id);
  const [pending, start] = useTransition();
  const [m, setM] = useState<Result>();
  if (schoolId) {
    return (
      <div className="flex flex-col gap-3">
        <p>Your school details are saved. Now pay for the year; you can invite teachers straight after.</p>
        <CheckoutButton label="Pay for School (yearly)" returnTo="/school" payload={{ kind: "subscription", plan: "SCHOOL", interval: "year", currency, schoolId }} />
      </div>
    );
  }
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => {
          const r = await createSchoolAction({
            name: val(f, "name"),
            billingName: val(f, "billingName"),
            billingEmail: val(f, "billingEmail"),
            address: val(f, "address"),
            country: val(f, "country"),
            taxId: val(f, "taxId"),
          });
          setM(r);
          if (r.ok && r.schoolId) setSchoolId(r.schoolId);
        });
      }}
    >
      <div className="sm:col-span-2">
        <Msg m={m} />
      </div>
      <TextField name="name" label="School name" required />
      <TextField name="billingName" label="Name on the invoice" />
      <TextField name="billingEmail" label="Billing email" type="email" />
      <TextField name="country" label="Country" />
      <div className="sm:col-span-2">
        <TextField name="address" label="Address" />
      </div>
      <TextField name="taxId" label="GST / VAT number" />
      <Button type="submit" pending={pending} className="self-end">
        Continue to payment
      </Button>
    </form>
  );
}

export function InvoiceRequestForm() {
  const [pending, start] = useTransition();
  const [m, setM] = useState<Result>();
  if (m?.ok) return <Msg m={m} />;
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => setM(await requestInvoiceAction(Object.fromEntries(f.entries()))));
      }}
    >
      <div className="sm:col-span-2">
        <Msg m={m} />
      </div>
      <TextField name="schoolName" label="School name" required />
      <TextField name="contactName" label="Your name" required />
      <TextField name="email" label="Email" type="email" required />
      <TextField name="phone" label="Phone" />
      <TextField name="country" label="Country" required />
      <TextField name="teachers" label="Number of teachers" type="number" required />
      <div className="sm:col-span-2">
        <TextField name="address" label="Billing address" required />
      </div>
      <TextField name="taxId" label="GST / VAT number" />
      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="font-semibold">
          Anything else? <span className="font-normal text-pencil">(optional)</span>
        </span>
        <textarea name="notes" rows={3} className="rounded-lg border-2 border-edge px-3 py-2" />
      </label>
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <Button type="submit" pending={pending} className="self-start">
        Request an invoice
      </Button>
    </form>
  );
}

type SchoolInfo = {
  name: string;
  billingName: string | null;
  billingEmail: string | null;
  address: string | null;
  country: string | null;
  taxId: string | null;
  showInFooter: boolean;
  hasLogo: boolean;
};

export function SchoolSettings({ school }: { school: SchoolInfo }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [m, setM] = useState<Result>();
  return (
    <div className="flex flex-col gap-6">
      <Msg m={m} />
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          start(async () => {
            setM(
              await updateSchoolAction({
                name: val(f, "name"),
                billingName: val(f, "billingName"),
                billingEmail: val(f, "billingEmail"),
                address: val(f, "address"),
                country: val(f, "country"),
                taxId: val(f, "taxId"),
                showInFooter: f.get("showInFooter") === "on",
              }),
            );
            router.refresh();
          });
        }}
      >
        <TextField name="name" label="School name" defaultValue={school.name} required />
        <TextField name="billingName" label="Name on invoices" defaultValue={school.billingName} />
        <TextField name="billingEmail" label="Billing email" type="email" defaultValue={school.billingEmail} />
        <TextField name="country" label="Country" defaultValue={school.country} />
        <div className="sm:col-span-2">
          <TextField name="address" label="Address" defaultValue={school.address} />
        </div>
        <TextField name="taxId" label="GST / VAT number" defaultValue={school.taxId} />
        <label className="flex items-center gap-3 self-end">
          <input type="checkbox" name="showInFooter" defaultChecked={school.showInFooter} className="size-5 accent-crayon" />
          Print our school name and logo on sheets
        </label>
        <Button type="submit" pending={pending} className="self-start">
          Save school details
        </Button>
      </form>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          start(async () => {
            setM(await uploadSchoolLogoAction(f));
            router.refresh();
          });
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">
            School logo <span className="font-normal text-pencil">(PNG, JPG or WebP, under 1 MB)</span>
          </span>
          <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" className="rounded-lg border-2 border-dashed border-edge bg-paper p-2" />
        </label>
        <Button type="submit" variant="secondary" pending={pending}>
          Upload logo
        </Button>
        {school.hasLogo ? (
          <button
            type="button"
            className="font-semibold text-danger underline"
            onClick={() =>
              start(async () => {
                const f = new FormData();
                f.set("remove", "1");
                setM(await uploadSchoolLogoAction(f));
                router.refresh();
              })
            }
          >
            Remove logo
          </button>
        ) : null}
      </form>
    </div>
  );
}

export function TeacherInvites({ members, seats }: { members: { id: string; email: string; role: string; status: string }[]; seats: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [m, setM] = useState<Result>();
  return (
    <div className="flex flex-col gap-4">
      <p className="text-pencil">
        {members.length} of {seats} places used.
      </p>
      <Msg m={m} />
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const email = val(new FormData(form), "email");
          start(async () => {
            const r = await inviteTeacherAction(email);
            setM(r);
            if (r.ok) form.reset();
            router.refresh();
          });
        }}
      >
        <label className="sr-only" htmlFor="invite-email">
          Teacher’s email
        </label>
        <input id="invite-email" name="email" type="email" required placeholder="teacher@school.example" className={`${input} min-w-64 flex-1`} />
        <Button type="submit" pending={pending}>
          Invite teacher
        </Button>
      </form>
      <ul className="divide-y divide-dashed divide-edge">
        {members.map((mem) => (
          <li key={mem.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>
              {mem.email} <span className="text-pencil">· {mem.role === "OWNER" ? "Owner" : mem.status === "ACTIVE" ? "Teacher" : "Invited"}</span>
            </span>
            {mem.role !== "OWNER" ? (
              <button
                type="button"
                className="font-semibold text-danger underline"
                aria-label={`Remove ${mem.email}`}
                onClick={() =>
                  start(async () => {
                    await removeMemberAction(mem.id);
                    router.refresh();
                  })
                }
              >
                Remove
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [m, setM] = useState<Result>();
  return (
    <div className="flex flex-col gap-4">
      <Msg m={m} />
      {m?.ok ? (
        <Button type="button" onClick={() => router.push("/school/dashboard")}>
          Open the school dashboard
        </Button>
      ) : (
        <Button type="button" pending={pending} onClick={() => start(async () => setM(await acceptInviteAction(token)))}>
          Accept invitation
        </Button>
      )}
    </div>
  );
}
