import assert from "node:assert/strict";
import test from "node:test";
import { assertLearnerDoctor } from "./assert-doctor-warning-set.mjs";

const version = "0.132.7";
function healthy() {
  const surfaces = {};
  for (const name of ["pin", "lockfile", "installed", "generation", "wiring", "readiness", "hookCommandForm", "skillPointers", "schemaCurrency"]) {
    surfaces[name] = { ok: true };
  }
  return { entry: "doctor", status: "completed", ok: true, user_md: { found: false }, resolution: { mode: "proceed", action_required: false }, summary: { errors: 0, warnings: 0 },
    findings: [{ check: "agent-hooks-live-probe", status: "registered-and-functional", live_probe: "passed" }],
    install_sync: { version, in_sync: true, exit_code: 0, surfaces } };
}

test("records the actual advisory checks and accepts a clean report", () => {
  const report = healthy();
  assert.deepEqual(assertLearnerDoctor(report, version), []);
  report.findings.push({ check: "lifecycle-occupancy", severity: "warning", status: "never_incepted", signal_only: true });
  report.summary.warnings = 1;
  assert.deepEqual(assertLearnerDoctor(report, version), ["lifecycle-occupancy"]);
  report.findings.push({ check: "dependency", severity: "warning", status: "Taskfile-unavailable", tool: "task", impact: "none" });
  report.summary.warnings = 2;
  assert.deepEqual(assertLearnerDoctor(report, version), ["lifecycle-occupancy", "dependency"]);
});

test("rejects version, wiring, or status drift even if the doctor summary says OK", () => {
  for (const change of [
    (r) => { r.install_sync.version = "0.119.11"; },
    (r) => { r.install_sync.in_sync = false; },
    (r) => { r.install_sync.exit_code = 1; },
    (r) => { delete r.install_sync.surfaces.pin; },
    (r) => { r.install_sync.surfaces.wiring.ok = false; },
    (r) => { r.summary.errors = 1; },
    (r) => { r.findings = [{ check: "wiring", severity: "error" }]; },
    (r) => { r.summary.warnings = 1; },
    (r) => { r.summary.warnings = 1; r.findings = [{ severity: "warning" }]; },
    (r) => { r.resolution.mode = "update"; },
    (r) => { r.resolution.action_required = true; },
    (r) => { r.status = "incomplete"; },
    (r) => { r.findings = []; },
    (r) => { r.findings[0].live_probe = "skipped"; },
    (r) => { r.user_md.found = true; },
    (r) => { r.summary.warnings = 1; r.findings = [{ check: "openclaw-skill-pins", severity: "warning", status: "missing" }]; },
    (r) => { r.summary.warnings = 1; r.findings = [{ check: "agent-hooks-live-probe", severity: "warning", status: "non-functional",
      powershell_reachability: { ok: false, skipped: false, source: null, detail: "Restricted PowerShell probe failed for deft-hook: ETIMEDOUT" } }]; },
    (r) => { r.summary.warnings = 1; r.findings = [{ check: "unexpected", severity: "warning", status: "missing" }]; },
    (r) => { r.summary.warnings = 1; r.findings = [{ check: "dependency", tool: "git", severity: "warning", status: "missing", impact: "blocking" }]; },
  ]) {
    const report = healthy();
    change(report);
    assert.throws(() => assertLearnerDoctor(report, version));
  }
});

test("records only the observed #6798 signatures for the released Windows attempt", () => {
  const root = String.raw`C:\lab\attempt-a`;
  const systemRoot = String.raw`C:\Windows`;
  const options = { platform: "win32", root, systemRoot };
  const source = root + String.raw`\.lab-tools\node_modules\.bin\deft-hook.cmd`;
  const timeout = { source: null, detail: String.raw`Restricted PowerShell probe failed for deft-hook: spawnSync C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe ETIMEDOUT` };
  const selected = { source, detail: "Restricted PowerShell selected " + source + " but launch failed (status=1): SRC|" + source };
  const lateTimeout = { source, detail: "Restricted PowerShell selected " + source +
    " but launch failed (status=null): spawnSync " + systemRoot + String.raw`\System32\WindowsPowerShell\v1.0\powershell.exe` + " ETIMEDOUT\r\nSRC|" + source };
  for (const signature of [timeout, selected, lateTimeout]) {
    const report = healthy();
    const row = { check: "agent-hooks-live-probe", severity: "warning", status: "non-functional",
      powershell_reachability: { ok: false, skipped: false, ...signature } };
    report.findings = [row];
    report.summary.warnings = 1;
    assert.throws(() => assertLearnerDoctor(report, version));
    assert.deepEqual(assertLearnerDoctor(report, version, options), ["agent-hooks-live-probe"]);
    assert.throws(() => assertLearnerDoctor(report, version, { ...options, platform: "linux" }));
    const nextRelease = structuredClone(report);
    nextRelease.install_sync.version = "0.132.8";
    assert.throws(() => assertLearnerDoctor(nextRelease, "0.132.8", options));
    for (const patch of [{ skipped: true }, { detail: signature.detail + " extra" }, { source: root + "\\other.cmd" }]) {
      const wrong = structuredClone(report);
      Object.assign(wrong.findings[0].powershell_reachability, patch);
      assert.throws(() => assertLearnerDoctor(wrong, version, options));
    }
    report.findings.push(row);
    report.summary.warnings++;
    assert.throws(() => assertLearnerDoctor(report, version, options));
  }
});
