import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join } from "node:path";
import { after, afterEach, test } from "node:test";
import { initializeLearnerProfile, learnerEnvironment, learnerNpmEnvironment } from "../labs/fixtures/learner-runtime.mjs";
import { fileURLToPath } from "node:url";
import {
  acceptAttempt,
  archiveAttempt as archiveAttemptRaw,
  createAttempt as createAttemptRaw,
  diagnoseAttempt,
  guardAttempt,
  installAttempt,
  main,
  previewReclaim,
  reclaimArchives,
  recoveryNpmrc,
  resetAttempt as resetAttemptRaw,
  repairAttempt,
  restoreAttempt,
} from "../labs/fixtures/02-disposable-initialization/init-lab.mjs";

const read = (path) => readFileSync(path, "utf8");
const courseRoot = dirname(dirname(fileURLToPath(import.meta.url)));
// Windows TEMP can use an 8.3 name. Give the helper the same native long path it prints and requires.
const hostTemporaryRoot = realpathSync.native(tmpdir());
const suiteTemporaryRoot = realpathSync.native(mkdtempSync(join(hostTemporaryRoot, "3ci-module02-suite-")));
const originalTemporaryEnvironment = new Map(
  ["TEMP", "TMP", "TMPDIR"].map((key) => [key, process.env[key]]),
);
for (const key of originalTemporaryEnvironment.keys()) process.env[key] = suiteTemporaryRoot;
const archivedForCleanup = new Set();
const parentsForCleanup = new Set();

function createAttempt(...args) {
  const root = createAttemptRaw(...args);
  parentsForCleanup.add(dirname(root));
  return root;
}

function resetAttempt(...args) {
  const root = resetAttemptRaw(...args);
  parentsForCleanup.add(dirname(root));
  return root;
}

function archiveAttempt(...args) {
  const archived = archiveAttemptRaw(...args);
  archivedForCleanup.add(dirname(archived));
  return archived;
}

afterEach(() => {
  const remaining = [...archivedForCleanup].filter((path) => existsSync(path));
  if (remaining.length > 0) reclaimArchives(remaining, { confirmed: true });
  for (const parent of parentsForCleanup) rmSync(parent, { force: true, recursive: true });
  archivedForCleanup.clear();
  parentsForCleanup.clear();
});

after(() => {
  for (const [key, value] of originalTemporaryEnvironment) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  rmSync(suiteTemporaryRoot, { force: true, recursive: true });
});

/** Replace the first occurrence positionally; the fixture is spliced, never rewritten by pattern. */
const splice = (text, find, replacement) => {
  const index = text.indexOf(find);
  assert.notEqual(index, -1, "fixture splice target not found: " + find);
  return text.slice(0, index) + replacement + text.slice(index + find.length);
};

const withEnvironment = (values, body) => {
  const restore = new Map(Object.keys(values).map((key) => [key, process.env[key]]));
  Object.assign(process.env, values);
  try {
    return body();
  } finally {
    for (const [key, value] of restore) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
};

test("every learner subprocess receives a private profile and only required host tool settings", (t) => {
  const root = realpathSync.native(mkdtempSync(join(suiteTemporaryRoot, "profile-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.throws(() => learnerEnvironment(root), /lacks a private learner profile/);
  initializeLearnerProfile(root);
  const environment = withEnvironment({ DEFT_HOOKS_PREFER_GLOBAL: "1", GIT_DIR: "/elsewhere/.git",
    npm_config_registry: "https://example.invalid", NPM_TOKEN: "fictional-token" }, () => learnerEnvironment(root));
  assert.equal(environment.PATH, process.env.PATH);
  assert.equal(environment.HOME, join(root, ".lab-home"));
  assert.equal(environment.USERPROFILE, environment.HOME);
  assert.equal(environment.TEMP, join(environment.HOME, "tmp"));
  for (const name of ["DEFT_HOOKS_PREFER_GLOBAL", "GIT_DIR", "npm_config_registry", "NPM_TOKEN"]) assert.equal(environment[name], undefined);
  if (process.platform === "win32") {
    assert.equal(environment.APPDATA, join(environment.HOME, "AppData", "Roaming"));
    assert.equal(environment.LOCALAPPDATA, join(environment.HOME, "AppData", "Local"));
    assert.equal(environment.HOMEDRIVE + environment.HOMEPATH, environment.HOME);
    assert.equal(environment.PSModulePath, join(environment.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "Modules"));
    assert.equal(dirname(environment.PSModuleAnalysisCachePath), environment.LOCALAPPDATA);
  }
});

test("create produces a guarded no-remote attempt and records no caller shell state", () => {
  const root = createAttempt();
  assert.equal(guardAttempt(root), root);
  const marker = JSON.parse(read(join(dirname(root), "lab-state.json")));
  assert.equal(marker.lab, "module-02");
  assert.equal(marker.root, root);
  assert.deepEqual(
    Object.keys(marker).sort(),
    ["fixtureDigest", "lab", "root", "schema"],
    "lab-state.json must replay no caller shell state",
  );
  const markerText = read(join(dirname(root), "lab-state.json"));
  for (const forbidden of ["PATH", "npmUserconfig", "NPM_CONFIG_USERCONFIG"]) {
    assert.equal(markerText.includes(forbidden), false, "lab-state.json must not replay caller state: " + forbidden);
  }
  const manifest = JSON.parse(read(join(root, "package.json")));
  assert.equal(manifest.devDependencies, undefined, "the greenfield installer owns the runtime pin");
  assert.equal(read(join(root, ".npmrc")).includes("registry=https://registry.npmjs.org/"), true);
  assert.equal(existsSync(join(dirname(root), "evidence.md")), true);
  archiveAttempt(root);
});

test("an empty, relative, reshaped, or stale root is a usage refusal, never a boundary stop", () => {
  const root = createAttempt();
  const stale = join(dirname(root), "attempt-99.zzzzzz");
  for (const supplied of ["", "   ", "labs/fixtures", "./attempt-01", stale, join(stale, "..") + "/", stale + "/.."]) {
    assert.throws(
      () => guardAttempt(supplied),
      (error) => {
        assert.match(error.message, /^Usage refusal: pass exactly one absolute attempt root/);
        assert.doesNotMatch(error.message, /Stop:/);
        return true;
      },
      "refused paste: " + JSON.stringify(supplied),
    );
  }
  for (const argv of [["guard"], ["polish", "/tmp/somewhere"], ["install", "/tmp/one", "/tmp/two"]]) {
    assert.throws(
      () => main(argv),
      (error) => {
        assert.match(error.message, /^Usage refusal: use create \| guard/);
        assert.doesNotMatch(error.message, /Stop:/);
        return true;
      },
      "refused argv: " + JSON.stringify(argv),
    );
  }
  archiveAttempt(root);
});

test("guard refuses the curriculum clone, a remote, and a changed pin without repairing them", () => {
  assert.throws(() => guardAttempt(courseRoot), /Stop: unsafe lab root/);
  const root = createAttempt();
  const config = join(root, ".git/config");
  const originalConfig = read(config);
  writeFileSync(config, originalConfig + '\n[remote "unexpected"]\n\turl = https://example.invalid/fictional.git\n');
  assert.throws(() => guardAttempt(root), /Stop: the disposable repository has a Git remote/);
  assert.match(read(config), /unexpected/);
  writeFileSync(config, originalConfig);
  const manifestPath = join(root, "package.json");
  const originalManifest = read(manifestPath);
  writeFileSync(manifestPath, splice(originalManifest, '"northstar-route-checker"', '"foreign-project"'));
  assert.throws(() => guardAttempt(root), /Stop: the attempt fixture differs from the supplied course fixture/);
  assert.match(read(manifestPath), /foreign-project/);
  writeFileSync(manifestPath, originalManifest);
  assert.equal(guardAttempt(root), root);
  const changedPin = { ...JSON.parse(originalManifest), devDependencies: { "@deftai/directive-runtime": "^0.132.1" } };
  writeFileSync(manifestPath, JSON.stringify(changedPin));
  assert.throws(() => guardAttempt(root), /Stop: the attempt fixture differs/);
  writeFileSync(manifestPath, originalManifest);
  archiveAttempt(root);
});

test("reset preserves the failed attempt and seeds the next one in the same guarded parent", () => {
  const first = createAttempt();
  writeFileSync(join(dirname(first), "evidence.md"), "preserved failure\n");
  const second = resetAttempt(first);
  assert.notEqual(first, second);
  assert.equal(dirname(second), dirname(first));
  assert.match(second, /attempt-02\./);
  assert.equal(existsSync(join(first, "package.json")), true);
  assert.equal(read(join(dirname(first), "evidence.md")), "preserved failure\n");
  assert.equal(guardAttempt(second), second);
  const archived = archiveAttempt(second);
  assert.equal(existsSync(join(archived, "evidence.md")), true);
  assert.equal(existsSync(dirname(first)), false);
});

test("reset rolls back a helper-created sibling when seeding stops before Git initialization", () => {
  const first = createAttempt();
  const parent = dirname(first);
  const markerBefore = read(join(parent, "lab-state.json"));
  let incompleteRoot;

  assert.throws(
    () => resetAttemptRaw(first, {
      beforeGitInit(root) {
        incompleteRoot = root;
        assert.equal(existsSync(join(root, ".git")), false, "the fault seam must run before Git initialization");
        assert.equal(read(join(parent, "lab-state.json")), markerBefore, "the new root must not be published before Git initialization");
        const error = new Error("simulated ENOSPC before Git initialization");
        error.code = "ENOSPC";
        throw error;
      },
    }),
    (error) => error.code === "ENOSPC" && /simulated ENOSPC/.test(error.message),
  );

  assert.ok(incompleteRoot, "the fault seam must expose the exact helper-created sibling");
  assert.equal(existsSync(incompleteRoot), false, "reset must remove only the exact unpublished sibling");
  assert.equal(read(join(parent, "lab-state.json")), markerBefore, "a failed reset must preserve the last valid marker");
  assert.deepEqual(
    readdirSync(parent, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name.startsWith("attempt-"))
      .map((entry) => entry.name),
    [basename(first)],
    "a failed reset must remove only its own incomplete sibling",
  );
  assert.equal(guardAttempt(first), first);
  assert.equal(existsSync(join(parent, "evidence.md")), true, "reset rollback must preserve retained evidence");

  const archiveRoot = dirname(archiveAttempt(first));
  assert.ok(previewReclaim().includes(archiveRoot), "the preserved installed attempt must remain reclaimable");
  reclaimArchives([archiveRoot], { confirmed: true });
  assert.equal(existsSync(archiveRoot), false, "confirmed reclaim must remove the archived prior attempt");
});

test("archive refuses to move the parent out from under the caller", () => {
  const root = createAttempt();
  const previous = process.cwd();
  process.chdir(root);
  try {
    assert.throws(() => archiveAttempt(root), /Stop: run archive from outside the attempt parent/);
  } finally {
    process.chdir(previous);
  }
  assert.equal(guardAttempt(root), root);
  archiveAttempt(root);
});

test("archive validates retained evidence before moving the Module 2 parent", () => {
  const root = createAttempt();
  const parent = dirname(root);
  const evidence = join(parent, "evidence.md");
  const retainedEvidence = join(parent, "evidence.retained.md");
  renameSync(evidence, retainedEvidence);

  assert.throws(() => archiveAttempt(root), /evidence note is missing/);
  assert.equal(existsSync(parent), true, "an evidence refusal must leave the live parent in place");
  assert.equal(guardAttempt(root), root, "an evidence refusal must preserve the valid printed root");

  renameSync(retainedEvidence, evidence);
  archiveAttempt(root);
});

test("reclaim previews without creating storage and deletes only a confirmed Module 2 archive", (t) => {
  const emptyTemporaryRoot = realpathSync.native(mkdtempSync(join(suiteTemporaryRoot, "3ci-module02-reclaim-empty-")));
  t.after(() => rmSync(emptyTemporaryRoot, { force: true, recursive: true }));
  assert.deepEqual(previewReclaim(emptyTemporaryRoot), []);
  assert.equal(
    existsSync(join(emptyTemporaryRoot, "3ci-directive-module-02-archive.missing")),
    false,
    "preview must not create an archive destination",
  );

  const live = createAttempt();
  mkdirSync(join(live, ".npm-cache"));
  writeFileSync(join(live, ".npm-cache", "live.txt"), "keep\n");
  const retired = createAttempt();
  mkdirSync(join(retired, ".npm-cache"));
  writeFileSync(join(retired, ".npm-cache", "retired.txt"), "remove\n");
  const archiveRoot = dirname(archiveAttempt(retired));
  const invalidArchive = join(dirname(archiveRoot), "3ci-directive-module-02-archive.BAD001");
  mkdirSync(invalidArchive);

  assert.ok(previewReclaim().includes(archiveRoot));
  assert.equal(previewReclaim().includes(invalidArchive), false, "preview must skip an invalid matching archive without hiding valid targets");
  assert.throws(() => reclaimArchives([invalidArchive], { confirmed: true }), /archive destination/);
  rmSync(invalidArchive, { recursive: true });
  assert.match(main(["reclaim"]), /3ci-directive-module-02-archive\./);
  assert.throws(() => reclaimArchives([archiveRoot]), /explicit confirmation/);
  assert.throws(() => reclaimArchives([live], { confirmed: true }), /archive destination/);
  assert.throws(() => reclaimArchives([courseRoot], { confirmed: true }), /archive destination/);
  assert.equal(main(["reclaim", "--confirm", archiveRoot]), "reclaimed=" + archiveRoot);
  assert.equal(existsSync(archiveRoot), false);
  assert.equal(read(join(live, ".npm-cache", "live.txt")), "keep\n");

  const archiveOutput = main(["archive", live]);
  assert.match(archiveOutput, /^archived=/);
  const liveArchive = archiveOutput.slice("archived=".length);
  archivedForCleanup.add(dirname(liveArchive));
  const replacement = main(["reset", liveArchive]);
  parentsForCleanup.add(dirname(replacement));
  assert.equal(guardAttempt(replacement), replacement);
  const liveArchiveRoot = dirname(liveArchive);
  const archivedLiveCache = join(liveArchive, basename(live), ".npm-cache");
  assert.equal(read(join(archivedLiveCache, "live.txt")), "keep\n");
  reclaimArchives([liveArchiveRoot], { confirmed: true });
  assert.equal(existsSync(archivedLiveCache), false);
  reclaimArchives([dirname(archiveAttempt(replacement))], { confirmed: true });
});

test("the pinned learner path installs, diagnoses, and accepts from separate helper invocations", { timeout: 600_000 }, (t) => {
  const caller = mkdtempSync(join(suiteTemporaryRoot, "caller-home-"));
  const skills = join(caller, ".openclaw", "workspace", "skills");
  mkdirSync(skills, { recursive: true });
  writeFileSync(join(skills, "keep.txt"), "caller-owned content\n");
  writeFileSync(join(caller, ".npmrc"), "registry=https://example.invalid/\n");
  const snapshot = () => readdirSync(caller, { recursive: true, withFileTypes: true }).map((entry) => {
    const path = join(entry.parentPath, entry.name);
    return [path, entry.isFile() ? readFileSync(path).toString("hex") : entry.isDirectory() ? "directory" : "link"];
  }).sort(([a], [b]) => a.localeCompare(b));
  const original = snapshot();
  const profileKeys = ["HOME", "USERPROFILE", "APPDATA", "LOCALAPPDATA"];
  const saved = new Map(profileKeys.map((key) => [key, process.env[key]]));
  for (const key of profileKeys) process.env[key] = caller;
  t.after(() => {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const root = createAttempt();
  const installed = withEnvironment(
    {
      DEFT_HOOKS_PREFER_GLOBAL: "1",
      npm_config_registry: "https://registry.northstar.invalid/",
      npm_config_always_auth: "true",
    },
    () => installAttempt(root),
  );
  assert.deepEqual(snapshot(), original, "install modified the caller profile");
  assert.equal(installed.root, root);
  assert.match(installed.commit, /^[0-9a-f]{40}$/);
  assert.ok(installed.trackable.includes("package-lock.json"));
  assert.equal(installed.toolchainHelpExit, 2);
  assert.equal(existsSync(join(dirname(root), "toolchain-help.txt")), true);

  const launcherDir = join(root, ".lab-tools/node_modules/.bin");
  const directiveLauncher = join(launcherDir, process.platform === "win32" ? "directive.cmd" : "directive");
  const deftLauncher = join(launcherDir, process.platform === "win32" ? "deft.cmd" : "deft");
  if (process.platform === "win32") {
    for (const name of ["directive", "deft", "deft-hook"]) {
      assert.equal(existsSync(join(launcherDir, name + ".ps1")), false);
      assert.ok(existsSync(join(launcherDir, name + ".cmd")));
    }
    const env = learnerEnvironment(root);
    env.PATH = launcherDir + delimiter + env.PATH;
    const shell = join(env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const script = [
      "[Console]::WriteLine('Started Restricted PowerShell')",
      "[Console]::Out.Flush()",
      "$command = Get-Command -Name deft-hook -ErrorAction Stop",
      "[Console]::WriteLine($command.Source)",
      "[Console]::Out.Flush()",
      "& $command.Source --help",
      "exit $LASTEXITCODE",
    ].join("; ");
    const started = Date.now();
    const probe = spawnSync(shell, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Restricted", "-Command", script], {
      cwd: root, env, encoding: "utf8", timeout: 60_000,
    });
    const diagnostic = [probe.error?.message, probe.stdout, probe.stderr].filter(Boolean).join("\n");
    assert.equal(probe.status, 2, "Restricted deft-hook --help must reach the released hook's usage check. " + diagnostic);
    assert.ok(probe.stdout.split(/\r?\n/).includes(join(launcherDir, "deft-hook.cmd")), diagnostic);
    console.log("Restricted PowerShell resolved and executed the private hook in " + (Date.now() - started) + " ms.");

    // Exercise the exact 0.132.1 doctor command separately so its timeout can be
    // distinguished from a failed native hook. Preserve the full doctor gate below.
    Object.assign(env, learnerNpmEnvironment(root));
    const resolveHook = "$cmd = Get-Command -Name deft-hook -ErrorAction Stop";
    const writeSource = "Write-Output ('SRC|' + $cmd.Source)";
    const invokeQuietly = "& $cmd.Source --help 1>$null 2>$null";
    const doctorScript = [resolveHook, writeSource, invokeQuietly].join("; ");
    const markerFile = join(env.TEMP, "restricted-probe-steps.txt");
    env.LAB_HOOK_DIAGNOSTIC_STEPS = markerFile;
    const mark = (stage) => "[IO.File]::AppendAllText($env:LAB_HOOK_DIAGNOSTIC_STEPS, '" + stage + " ')";
    const staged = (output) => [mark("start"), resolveHook, mark("resolved"), output, mark("printed"),
      invokeQuietly, mark("invoked")].join("; ");
    for (const [label, command, childStdin] of [
      ["release command", doctorScript, "pipe"],
      ["release command with closed stdin", doctorScript, "ignore"],
      ["release command stages", staged(writeSource), "pipe"],
      ["console output stages", staged("[Console]::Out.WriteLine('SRC|' + $cmd.Source)"), "pipe"],
    ]) {
      writeFileSync(markerFile, "");
      const begin = Date.now();
      const attempt = spawnSync(shell, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Restricted", "-Command", command], {
        cwd: root, env, encoding: "utf8", windowsHide: true, timeout: 20_000, stdio: [childStdin, "pipe", "pipe"],
      });
      console.log("Windows hook diagnostic " + JSON.stringify({ label, elapsedMs: Date.now() - begin,
        stages: read(markerFile).trim(), status: attempt.status, error: attempt.error?.code,
        stdout: attempt.stdout?.trim(), stderr: attempt.stderr?.trim() }));
    }
  }
  const runtime = join(root, "node_modules/@deftai/directive-runtime");
  const expected = JSON.parse(read(join(courseRoot, "package.json"))).directiveTraining.migrationTarget;
  assert.equal(existsSync(directiveLauncher), true);
  assert.equal(existsSync(deftLauncher), true);
  assert.equal(existsSync(join(root, "node_modules/.bin/directive")), false);
  assert.equal(JSON.parse(read(join(runtime, "package.json"))).version, expected);
  assert.equal(JSON.parse(read(join(root, "package.json"))).devDependencies["@deftai/directive-runtime"], expected);
  assert.ok(installed.trackable.includes(".deft/directive/data-schema.json"));
  assert.ok(!installed.trackable.some((path) => path.startsWith(".lab-tools/")));

  // Directory junctions exercise the boundary on Windows without requiring file-symlink privilege.
  const unrelated = mkdtempSync(join(suiteTemporaryRoot, "unrelated-"));
  const sentinel = join(unrelated, "keep.txt");
  writeFileSync(sentinel, "untouched\n");
  const linkedProfileFile = join(root, ".lab-home", "linked-file");
  linkSync(sentinel, linkedProfileFile);
  try {
    assert.throws(() => main(["version", root]), /profile contains a linked or special file/);
  } finally {
    unlinkSync(linkedProfileFile);
  }
  for (const relative of [".npmrc", ".lab-home", ".lab-home/tmp", ".lab-tools", "node_modules/@deftai", ".githooks", ".deft/directive"]) {
    const path = join(root, relative);
    const retained = join(dirname(root), "preserved-link-target");
    renameSync(path, retained);
    try {
      symlinkSync(unrelated, path, process.platform === "win32" ? "junction" : "dir");
      assert.throws(() => restoreAttempt(root), /link/);
      assert.throws(() => repairAttempt(root), /link/);
      assert.deepEqual(readdirSync(unrelated), ["keep.txt"]);
      assert.equal(read(sentinel), "untouched\n");
    } finally {
      if (existsSync(path)) unlinkSync(path);
      renameSync(retained, path);
    }
  }
  // Publishing a fresh report replaces the old entry. It must never overwrite another file sharing the old inode.
  linkSync(sentinel, join(dirname(root), "doctor-full.json"));
  const diagnosis = diagnoseAttempt(root);
  assert.deepEqual({ doctorExit: diagnosis.doctorExit, toolchainExit: diagnosis.toolchainExit }, { doctorExit: 0, toolchainExit: 0 });
  const doctor = JSON.parse(read(diagnosis.doctorReport));
  assert.equal(doctor.install_sync.in_sync, true);
  assert.equal(doctor.install_sync.version, expected);
  assert.equal(read(sentinel), "untouched\n");
  assert.equal(acceptAttempt(root), "PASS");

  assert.ok(main(["version", root]).includes("launcher " + expected));
  assert.ok(main(["upgrade-preview", root]).includes(expected));
  const lockPath = join(root, "package-lock.json");
  const originalLock = read(lockPath);
  writeFileSync(lockPath, originalLock + "\n");
  assert.throws(() => restoreAttempt(root), /git diff --exit-code/);
  assert.equal(read(lockPath), originalLock + "\n");
  writeFileSync(lockPath, originalLock);

  renameSync(runtime, join(dirname(root), "preserved-runtime"));
  assert.throws(() => acceptAttempt(root), /Runtime refusal: expected a package file/);
  restoreAttempt(root);
  assert.equal(JSON.parse(read(join(runtime, "package.json"))).version, expected);

  const hook = join(root, ".githooks/pre-commit");
  const hookContents = read(hook);
  renameSync(hook, join(dirname(root), "preserved-pre-commit"));
  repairAttempt(root);
  assert.deepEqual(snapshot(), original, "repair modified the caller profile");
  assert.equal(read(hook), hookContents);
  assert.equal(acceptAttempt(root), "PASS");

  const drill = recoveryNpmrc(root);
  assert.match(drill, /^npmrc=/m);
  assert.match(drill, /^registry=https?:\/\//m);
  assert.equal(dirname(drill.split("\n")[0].slice("npmrc=".length)), dirname(root));

  // A missing or non-executable attempt launcher must refuse before any spawn and must
  // never fall through to a host-global `deft`, even when one is installed on this machine.
  renameSync(deftLauncher, deftLauncher + ".preserved");
  assert.throws(
    () => acceptAttempt(root),
    (error) => {
      assert.match(error.message, /^Runtime refusal: the attempt launcher is missing or not executable/);
      assert.doesNotMatch(error.message, /Stop:/);
      return true;
    },
  );
  renameSync(deftLauncher + ".preserved", deftLauncher);
  if (process.platform !== "win32") {
    // A present-but-non-executable launcher must fail the same way: existence is weaker than `test -x`.
    chmodSync(deftLauncher, 0o644);
    assert.throws(
      () => acceptAttempt(root),
      (error) => {
        assert.match(error.message, /^Runtime refusal: the attempt launcher is missing or not executable/);
        assert.doesNotMatch(error.message, /Stop:/);
        return true;
      },
    );
    chmodSync(deftLauncher, 0o755);
  }
  assert.equal(acceptAttempt(root), "PASS");

  assert.throws(() => installAttempt(root), /Stop: install needs a fresh attempt/);
  const archived = archiveAttempt(root);
  assert.equal(existsSync(join(archived, basename(root), ".lab-home")), true);
  assert.deepEqual(snapshot(), original, "a Lab 2 bookend modified the caller profile");
  assert.equal(existsSync(join(archived, "doctor-full.json")), true);
  assert.equal(existsSync(dirname(root)), false);
});
