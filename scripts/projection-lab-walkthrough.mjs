// Replay the published learner commands in their native shell. The temporary home belongs to this run.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { initializeLearnerProfile, learnerEnvironment } from "../labs/fixtures/learner-runtime.mjs";

const course = dirname(dirname(fileURLToPath(import.meta.url)));
const lesson = readFileSync(join(course, "labs/05-projection-drift-recovery.md"), "utf8").replace(/\r\n/g, "\n");
const powershell = process.platform === "win32";
const shell = powershell ? "pwsh" : process.platform === "darwin" ? "zsh" : "bash";
const sandbox = realpathSync.native(mkdtempSync(join(tmpdir(), "training-lab5-walkthrough-")));
initializeLearnerProfile(sandbox);
const env = learnerEnvironment(sandbox);
// The learner helper refuses inherited Git overrides. The outer test already has a private profile.
delete env.GIT_CONFIG_GLOBAL;
delete env.GIT_CONFIG_NOSYSTEM;
const blocks = [];
for (const match of lesson.matchAll(/^(`{3})(sh|powershell)\n([\s\S]*?)^\1$/gm)) {
  if (match[2] !== (powershell ? "powershell" : "sh")) continue;
  const before = lesson.slice(0, match.index);
  const heading = [...before.matchAll(/^#{2,3} (.+)$/gm)].at(-1)[1];
  if (heading === "Disk-full recovery") continue;
  if (heading.startsWith("Task 3")) {
    // Perform exactly the single editor change between the published Task 2 and Task 3 blocks.
    const editor = 'node -e \'const fs=require("node:fs");const p="xbrief/PROJECT-DEFINITION.xbrief.json";const s=fs.readFileSync(p,"utf8");const before="Normalize fictional stop codes.";if(s.split(before).length!==2)throw Error("ambiguous source edit");fs.writeFileSync(p,s.replace(before,"Normalize and validate fictional stop codes."));\'';
    blocks.push("node projection-lab.mjs guard", editor);
  }
  blocks.push(match[3]);
}
assert.equal(blocks.length, 13, "expected the complete learner setup, drift, acceptance, reset and both archive blocks");
const script = join(sandbox, "walkthrough." + (powershell ? "ps1" : "sh"));
writeFileSync(script, blocks.join("\n\n") + "\n", { flag: "wx" });
const args = powershell ? ["-NoProfile", "-NonInteractive", "-File", script] : [script];
const result = spawnSync(shell, args, { cwd: course, env, encoding: "utf8", timeout: 720_000, maxBuffer: 16 * 1024 * 1024 });
process.stdout.write(result.stdout ?? "");
process.stderr.write(result.stderr ?? "");
assert.ifError(result.error);
assert.equal(result.status, 0, "walkthrough failed; evidence retained at " + sandbox);
assert.equal((result.stderr.match(/generated codebase MAP is stale/g) ?? []).length, 2, "expected both stale cases");
assert.match(result.stdout, /OK: source edit, existing MAP, and bounded diff/);
console.log("Lab 5 published walkthrough passed using " + process.platform + "/" + shell);
rmSync(sandbox, { recursive: true });
