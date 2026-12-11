// Publishes my MohammadYehya repo's site data into public/MohammadYehya, so the site runs locally the way it does
// live. The same build.py the repo's publish runs, so a mistake in the data shows up here first.
//
//   npm run data [path to MohammadYehya] [path to the CV]
//
// The CV is MohammadYehya's main.pdf if it's been built, otherwise the one from the last run.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repo = resolve(process.argv[2] ?? "../MohammadYehya");
const out = resolve("public/MohammadYehya");
const last = join(out, "main.pdf");
let cv = process.argv[3] ?? [join(repo, "main.pdf"), last].find(existsSync);
if (!cv) {
  console.error(`No CV: build ${join(repo, "main.pdf")} or pass the CV's path after the repo's`);
  process.exit(1);
}
// The publish starts by clearing its folder, the last run's CV with it
if (resolve(cv) === last) {
  cv = join(mkdtempSync(join(tmpdir(), "cv-")), "main.pdf");
  copyFileSync(last, cv);
}
const python = process.platform === "win32" ? "python" : "python3";
const run = spawnSync(python, [join(repo, "site", "build.py"), cv, out], { stdio: "inherit" });
if (run.error) console.error(`Couldn't run ${python}: ${run.error.message}. The publish needs Python 3.9 or later`);
process.exit(run.status ?? 1);
