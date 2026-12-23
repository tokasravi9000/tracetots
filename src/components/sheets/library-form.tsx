"use client";

import Form from "next/form";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * The library's search and filter form. With JavaScript, changing a filter applies it straight
 * away and the "Show sheets" button (marked `data-no-js-only`) is hidden; without JavaScript the
 * form still works with that button.
 */
export function LibraryForm({
  action,
  className,
  children,
}: {
  action: string;
  className?: string;
  children: React.ReactNode;
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <Form
      action={action}
      data-js={hydrated ? "" : undefined}
      className={`group ${className ?? ""}`}
      onChange={(e) => {
        if (e.target instanceof HTMLSelectElement) e.currentTarget.requestSubmit();
      }}
    >
      {children}
    </Form>
  );
}
