/**
 * CSV for the admin report exports (RFC 4180, opens in Excel and Google Sheets).
 * Text that starts with = + - @ (or a tab/CR) is prefixed with ' so a name like
 * "=HYPERLINK(…)" typed at sign-up can't run as a formula in the admin's spreadsheet.
 */
export type CsvValue = string | number | bigint | boolean | Date | null | undefined;

export function csvCell(v: CsvValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString();
  if (typeof v !== "string") return String(v);
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const csvRow = (values: CsvValue[]) => values.map(csvCell).join(",") + "\r\n";

/** Byte-order mark so Excel reads UTF-8 (Hindi titles, accents) correctly. */
export const CSV_BOM = "﻿";
