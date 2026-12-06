import "server-only";
import { env } from "@/lib/env";
import { createLocalDriver } from "./local";
import { createS3Driver } from "./s3";
import type { StorageDriver } from "./types";

export type { StorageDriver } from "./types";

export const storage: StorageDriver =
  env.STORAGE_DRIVER === "s3"
    ? createS3Driver({
        bucket: env.S3_BUCKET!,
        region: env.S3_REGION,
        endpoint: env.S3_ENDPOINT,
        accessKeyId: env.S3_ACCESS_KEY_ID!,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
      })
    : createLocalDriver(env.LOCAL_STORAGE_DIR, env.FILE_SIGNING_SECRET!);

/** Storage key conventions, kept in one place. */
export const storageKeys = {
  worksheetPdf: (worksheetId: string, paper: "A4" | "LETTER") => `worksheets/${worksheetId}/sheet-${paper.toLowerCase()}.pdf`,
  worksheetPreview: (worksheetId: string, ext: string) => `worksheets/${worksheetId}/preview.${ext}`,
  /** "Download as image" PNG, made on first request (see src/lib/worksheets/image.ts). */
  worksheetImage: (worksheetId: string, paper: "A4" | "LETTER") => `worksheets/${worksheetId}/sheet-${paper.toLowerCase()}.png`,
};
