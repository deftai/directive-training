// Maintainer-only comparison. The ordinary Lab 2 jobs always use the package published on npm.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { acceptAttempt, createAttempt, diagnoseAttempt, installAttempt } from "../labs/fixtures/02-disposable-initialization/init-lab.mjs";
import { launcherBinDirectory, learnerEnvironment, learnerNpmEnvironment, learnerVersion } from "../labs/fixtures/learner-runtime.mjs";

const releaseCommit = "e9361a5b2bfeb6ccf417c82158f6e17053a69e06";
const publishedModuleHash = "cdd54a02a40815df1c02fdbb289ab9f25647a8571fadcc0c933a7c26732b7016";
const patch = fileURLToPath(new URL("../maintainers/patches/directive-0.132.1-windows-doctor.patch", import.meta.url));
const upstreamModule = "packages/core/src/verify-env/command-spawn.ts";

assert.equal(process.platform, "win32", "this verification requires native Windows");
assert.equal(process.argv.length, 3, "pass the patched, release-pinned upstream checkout");
assert.equal(learnerVersion, "0.132.1", "this backport comparison belongs to 0.132.1");
const upstream = realpathSync.native(resolve(process.argv[2]));
const git = (...args) => execFileSync("git", ["-C", upstream, ...args], { encoding: "utf8" }).trim();
assert.equal(git("rev-parse", "HEAD"), releaseCommit);
git("apply", "--reverse", "--check", patch);
assert.deepEqual(git("diff", "--name-only").split(/\r?\n/).sort(), [upstreamModule, upstreamModule.replace(".ts", ".test.ts")].sort());

const root = createAttempt();
installAttempt(root);
const modulePath = join(root, "node_modules", "@deftai", "directive-runtime", "vendor", "directive-core", "dist", "verify-env", "command-spawn.js");
assert.equal(realpathSync.native(modulePath), modulePath);
assert.equal(lstatSync(modulePath).nlink, 1);
const original = readFileSync(modulePath);
assert.equal(createHash("sha256").update(original).digest("hex"), publishedModuleHash);
const { probePowershellBinReachability } = await import(pathToFileURL(modulePath));
const bin = launcherBinDirectory(root);

function probe(label, env) {
  // Use the same hook, project cwd, Restricted policy and release timeout in both profiles.
  env.PATH = bin + delimiter + env.PATH;
  const started = Date.now();
  const result = probePowershellBinReachability("deft-hook", { env });
  console.log(JSON.stringify({ label, elapsedMs: Date.now() - started, ...result }));
  assert.equal(result.skipped, false);
  if (result.source || result.ok) assert.equal(realpathSync.native(result.source), join(bin, "deft-hook.cmd"));
}

const cwd = process.cwd();
process.chdir(root);
try {
  probe("published probe / private learner profile", { ...learnerEnvironment(root), ...learnerNpmEnvironment(root) });
  // A fresh GitHub-hosted VM can also exercise its normal OS profile. Only pass Windows
  // system and profile settings to this control. Never use a developer's personal profile.
  if (process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_ENVIRONMENT === "github-hosted") {
    const machine = {};
    for (const name of ["PATH", "SystemRoot", "SystemDrive", "windir", "COMSPEC", "PATHEXT", "OS", "COMPUTERNAME",
      "ProgramData", "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432", "CommonProgramFiles", "CommonProgramFiles(x86)",
      "CommonProgramW6432", "ALLUSERSPROFILE", "PUBLIC", "USERDOMAIN", "USERNAME", "USERPROFILE",
      "HOMEDRIVE", "HOMEPATH", "APPDATA", "LOCALAPPDATA", "TEMP", "TMP", "PSModulePath"]) {
      if (process.env[name]) machine[name] = process.env[name];
    }
    probe("published probe / runner OS profile", machine);
  }
} finally {
  process.chdir(cwd);
}

// Stage just the reviewed source change in this separate attempt. A new Node process
// for full doctor then imports the backport from the runtime it actually diagnoses.
const candidate = stripTypeScriptTypes(readFileSync(join(upstream, upstreamModule), "utf8"), { mode: "transform" });
try {
  writeFileSync(modulePath, candidate);
  const { doctorReport } = diagnoseAttempt(root);
  const report = JSON.parse(readFileSync(doctorReport, "utf8"));
  const hook = report.findings.find((row) => row.check === "agent-hooks-live-probe");
  assert.equal(hook?.status, "registered-and-functional", JSON.stringify(hook));
  assert.ok(hook.registrations.some((registration) => registration.status !== "disabled"));
  assert.equal(acceptAttempt(root), "PASS");
  console.log("Backport full doctor and Lab 2 acceptance passed with native hooks enabled. Evidence directory: " + dirname(root));
} finally {
  writeFileSync(modulePath, original);
}
