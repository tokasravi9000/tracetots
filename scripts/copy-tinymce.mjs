// Copies the self-hosted TinyMCE editor (admin only) into public/tinymce.
// Runs on every `npm install` (postinstall), so the files always match the installed version.
// Nothing is loaded from Tiny's cloud: no API key, no third-party requests.
import { cpSync, existsSync, rmSync } from "node:fs";

const from = "node_modules/tinymce";
const to = "public/tinymce";
if (!existsSync(from)) {
  console.warn("tinymce not installed; skipping copy");
  process.exit(0);
}
rmSync(to, { recursive: true, force: true });
cpSync(from, to, {
  recursive: true,
  filter: (src) => !/\.(d\.ts|md)$|package\.json$|bower\.json$|composer\.json$/.test(src),
});
console.log("TinyMCE copied to public/tinymce");
