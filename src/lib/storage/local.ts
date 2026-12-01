import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageDriver } from "./types";
import { createSignature } from "./signing";

/** Stores files on disk (development only). Served by app/api/files/[...key]/route.ts. */
export function createLocalDriver(rootDir: string, secret: string): StorageDriver {
  const root = path.resolve(rootDir);

  const resolve = (key: string) => {
    const full = path.resolve(root, key);
    if (!full.startsWith(root + path.sep)) throw new Error("Invalid storage key");
    return full;
  };

  return {
    async put(key, body) {
      const full = resolve(key);
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, body);
    },
    async get(key) {
      try {
        return new Uint8Array(await readFile(resolve(key)));
      } catch {
        return null;
      }
    },
    async delete(key) {
      await rm(resolve(key), { force: true });
    },
    async signedUrl(key, { expiresIn = 300, downloadName } = {}) {
      const exp = Math.floor(Date.now() / 1000) + expiresIn;
      const dl = downloadName ?? "";
      const params = new URLSearchParams({ exp: String(exp), sig: createSignature(secret, key, exp, dl) });
      if (dl) params.set("dl", dl);
      const encodedKey = key.split("/").map(encodeURIComponent).join("/");
      return `/api/files/${encodedKey}?${params}`;
    },
  };
}
