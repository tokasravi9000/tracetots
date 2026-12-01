"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { field } from "@/components/admin/styles";
import { uploadDrawingAction } from "@/lib/drawings/actions";

/** Upload a step-drawing SVG. Files without <g id="step-N"> layers are rejected with reasons. */
export function UploadDrawing() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [r, setR] = useState<Awaited<ReturnType<typeof uploadDrawingAction>>>();
  return (
    <form
      className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const res = await uploadDrawingAction(fd);
          setR(res);
          if (res.ok && res.slug) router.push(`/admin/drawings/${res.slug}`);
        });
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">SVG file with step layers</span>
        <input type="file" name="file" accept=".svg,image/svg+xml" required className={`${field} py-2`} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">Name (slug)</span>
        <input name="slug" placeholder="from the file name" className={field} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">Theme</span>
        <select name="theme" className={field}>
          <option value="animals">Animals</option>
          <option value="nature">Nature</option>
          <option value="things">Things</option>
          <option value="seasonal">Seasonal</option>
        </select>
      </label>
      <Button type="submit" pending={pending}>
        Upload
      </Button>
      {r ? (
        <div className="sm:col-span-4">
          <Alert tone={r.ok ? "success" : "error"}>
            {r.message}
            {r.errors?.length ? (
              <ul className="mt-1 list-disc pl-5">
                {r.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            ) : null}
          </Alert>
        </div>
      ) : null}
    </form>
  );
}
