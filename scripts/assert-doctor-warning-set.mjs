import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
    case "openclaw-skill-pins":
      return row.status === "missing";
    case "openclaw-soft-agents-rebind":
      return row.status === "incomplete";
    default:
      return false;
  }
}

/** Verify doctor evidence from the released project. Advisory findings vary by host. */
export function assertLearnerDoctor(report, expectedVersion) {
  assert.equal(report.entry, "doctor", "expected a doctor report");
  assert.equal(report.status, "completed", "doctor did not finish");
  assert.equal(report.ok, true, "doctor failed");
  assert.equal(report.summary?.errors, 0, "doctor reported errors");
  assert.equal(report.install_sync?.version, expectedVersion, "unexpected runtime version");
  assert.equal(report.install_sync.in_sync, true, "installation is out of sync");
  assert.equal(report.install_sync.exit_code, 0, "install synchronization failed");
  assert.equal(report.resolution?.mode, "proceed", "doctor requires installation recovery");
  assert.equal(report.resolution.action_required, false, "doctor reported an outstanding recovery");
  for (const name of requiredSurfaces) {
    assert.equal(report.install_sync.surfaces?.[name]?.ok, true, "unhealthy install surface: " + name);
  }
  assert.ok(Array.isArray(report.findings), "missing findings");
  assert.ok(report.findings.every((row) => row.severity !== "error"), "doctor found an error");
  const warnings = report.findings.filter((row) => row.severity === "warning");
  for (const row of warnings) {
    assert.ok(expectedLabAdvisory(row), "Unclassified Lab 2 doctor warning: " + row.check + " (" + row.status + ")");
  }
  assert.equal(warnings.length, report.summary.warnings, "warning summary disagrees with findings");
  return warnings.map((row) => row.check);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length, 3, "supply the captured doctor JSON path");
  const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const warnings = assertLearnerDoctor(report, pkg.directiveTraining.migrationTarget);
  console.log("Installation verified. Advisory findings: " + (warnings.join(", ") || "none"));
}
