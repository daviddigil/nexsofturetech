// Builds the static site into out/ and fails with diagnostics if no export was written.
// Note: a host that treats this as a Next.js *server* app (Hostinger's "Next.js"
// application type) rewrites next.config.mjs to `output: "standalone"`, which cancels
// the export. Deploy it as a static front-end app instead (see docs/DEPLOY-HOSTINGER.md).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const env = { ...process.env };

for (const key of ["NEXT_ADAPTER_PATH", "NEXT_PRIVATE_STANDALONE", "__NEXT_PRIVATE_STANDALONE_CONFIG"]) {
  if (env[key] !== undefined) {
    console.log(`build: ignoring host override ${key}`);
    delete env[key];
  }
}

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const result = spawnSync(process.execPath, [next, "build", "--webpack"], { cwd: root, env, stdio: "inherit" });
if (result.status !== 0) process.exit(result.status ?? 1);

if (!existsSync(new URL("../out/en/index.html", import.meta.url))) {
  // Diagnostics: file names and variable NAMES only, never values.
  console.error("build: next build finished but wrote no static export in out/.");
  console.error("next config files:", readdirSync(root).filter((f) => f.includes("next.config")).join(", "));
  console.error(readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8"));
  console.error("NEXT* variables set:", Object.keys(process.env).filter((k) => k.includes("NEXT")).join(", ") || "none");
  process.exit(1);
}

await import("./postbuild.mjs");
