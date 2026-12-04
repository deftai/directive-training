import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { win32 } from "node:path";
import { pathToFileURL } from "node:url";

const requiredSurfaces = [
  "pin", "lockfile", "installed", "generation", "wiring",
  "readiness", "hookCommandForm", "skillPointers", "schemaCurrency",
];

// These specific advisories apply to the fresh, CLI-only Lab 2 exercise.
// A new warning needs a maintainer to examine it before it can count as a pass.
function expectedLabAdvisory(row) {
  switch (row.check) {
    case "lifecycle-occupancy":
    case "lifecycle-occupancy-next":
      return row.status === "never_incepted" && row.signal_only === true;
    case "dependency":
      return row.tool === "task" && row.status === "Taskfile-unavailable" && row.impact === "none";
    default:
      return false;
  }
}

export const windowsHookOpen = "WINDOWS_HOOK_UNVERIFIED";

function matchesWindows6798(row, root, systemRoot) {
  if (!root || !systemRoot || !win32.isAbsolute(root) || !win32.isAbsolute(systemRoot)) return false;
  const probe = row.powershell_reachability;
  if (row.check !== "agent-hooks-live-probe" || row.status !== "non-functional" ||
      probe?.ok !== false || probe.skipped !== false) return false;
  const shell = win32.join(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  if (probe.source === null) return probe.detail === "Restricted PowerShell probe failed for deft-hook: spawnSync " + shell + " ETIMEDOUT";
  const expected = win32.join(root, ".lab-tools", "node_modules", ".bin", "deft-hook.cmd");
  if (typeof probe.source !== "string" || win32.normalize(probe.source).toLowerCase() !== expected.toLowerCase()) return false;
  const selected = "Restricted PowerShell selected " + probe.source + " but launch failed (status=";
  if (probe.detail === selected + "1): SRC|" + probe.source) return true;
  // The release may time out after it has flushed the selected command to stdout.
  const afterDiscovery = "spawnSync " + shell + " ETIMEDOUT\nSRC|" + probe.source;
  return typeof probe.detail === "string" && probe.detail.replaceAll("\r\n", "\n") ===
    selected + "null): " + afterDiscovery.slice(0, 240);
}

/** Verify doctor evidence from the released project. Advisory findings vary by host. */
export function assertLearnerDoctor(report, expectedVersion, options = {}) {
  assert.equal(report.entry, "doctor", "expected a doctor report");
  assert.equal(report.status, "completed", "doctor did not finish");
  assert.equal(report.ok, true, "doctor failed");
  assert.equal(report.summary?.errors, 0, "doctor reported errors");
  assert.equal(report.install_sync?.version, expectedVersion, "unexpected runtime version");
  assert.equal(report.install_sync.in_sync, true, "installation is out of sync");
  assert.equal(report.install_sync.exit_code, 0, "install synchronization failed");
  assert.equal(report.resolution?.mode, "proceed", "doctor requires installation recovery");
  assert.equal(report.resolution.action_required, false, "doctor reported an outstanding recovery");
  assert.equal(report.user_md?.found, false, "the isolated lab profile unexpectedly resolved USER.md");
  for (const name of requiredSurfaces) {
    assert.equal(report.install_sync.surfaces?.[name]?.ok, true, "unhealthy install surface: " + name);
  }
  assert.ok(Array.isArray(report.findings), "missing findings");
  assert.ok(report.findings.every((row) => row.severity !== "error"), "doctor found an error");
  const warnings = report.findings.filter((row) => row.severity === "warning");
  let hookOpen = false;
  for (const row of warnings) {
    if (options.platform === "win32" && expectedVersion === "0.132.7" && !hookOpen &&
        matchesWindows6798(row, options.root, options.systemRoot)) {
      hookOpen = true;
      continue;
    }
    assert.ok(expectedLabAdvisory(row),
      "Unclassified Lab 2 doctor warning: " + row.check + " (" + row.status + "). " + (row.message ?? ""));
  }
  const hookRows = report.findings.filter((row) => row.check === "agent-hooks-live-probe");
  assert.equal(hookRows.length, 1, "expected exactly one live hook probe result");
  if (!hookOpen) {
    assert.equal(hookRows[0].status, "registered-and-functional", "doctor did not verify hook registration");
    assert.equal(hookRows[0].live_probe, "passed", "doctor did not pass the live hook probe");
  }
  assert.equal(warnings.length, report.summary.warnings, "warning summary disagrees with findings");
  return warnings.map((row) => row.check);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[3] === "--record-6798" && process.argv[4];
  assert.ok(process.argv.length === 3 || (process.argv.length === 5 && root), "supply doctor JSON and optionally --record-6798 <attempt>");
  const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const warnings = assertLearnerDoctor(report, pkg.directiveTraining.migrationTarget, root ? { platform: process.platform, systemRoot: process.env.SystemRoot, root } : {});
  console.log("Doctor findings: " + (warnings.join(", ") || "none"));
  if (warnings.includes("agent-hooks-live-probe")) console.log(windowsHookOpen);
}
