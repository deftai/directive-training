import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { assertNoGitRedirection, assertPlainTree, git, safePath, sameFileSystemEntry } from "./safety.mjs";

const fixture = dirname(fileURLToPath(import.meta.url));
const read = (path) => readFileSync(path, "utf8");
const exactVersion = "0.132.7";
// Copied helpers retain identity/archive guards; installation and execution use the course helper.
const runtime = basename(fixture) === "repo" ? undefined : await import("../learner-runtime.mjs");
function courseRuntime() {
  assert.ok(runtime, "Run this command with the original course helper.");
  return runtime;
}
const storyFile = "fictional-summary.xbrief.json";
const storyPath = `xbrief/active/${storyFile}`;
const testPath = "test/summary.test.mjs";
const sourcePath = "src/summary.mjs";
const qualityPath = "quality-record.json";
const allowedWorkFiles = [qualityPath, sourcePath, testPath];
const immutableGateFiles = [
  "Taskfile.yml",
  "gates-lab.mjs",
  "package.json",
  "safety.mjs",
  "scripts/verify-quality-record.mjs",
  "xbrief/PROJECT-DEFINITION.xbrief.json",
];
const fixtureFiles = [
  "Taskfile.yml",
  "gates-lab.mjs",
  "package.json",
  qualityPath,
  "safety.mjs",
  "scripts/verify-quality-record.mjs",
  sourcePath,
  testPath,
];
const archiveUsage = "Archive requires one explicit absolute canonical lab root. Run the original course helper from outside the attempt parent.";
const reclaimConfirmationRefusal = "Stop: reclaim apply requires explicit confirmation. Run reclaim to preview exact archive paths, then pass --confirm followed by only those paths.";
const reclaimTargetRefusal = "Stop: reclaim accepts only exact absolute canonical Module 11 archive destinations printed by the current preview.";
const archiveDirectoryName = "3ci-directive-lab-archive";
const archivedParentPattern = /^3ci-directive-lab11-[A-Za-z0-9]{6}$/;
const gitignore = [
  "/.lab-home/", "/node_modules/", "/.npm-cache/", "/.lab-tools/", "/.deft/", "/.deft-cache/",
  "/.agents/", "/.claude/", "/.codex/", "/.cursor/", "/.grok/", "/.github/", "/.pi/deft-hook.mjs", "/.pi/extensions/deft-directive.js",
  "/.githooks/", "/AGENTS.md", "/greptile.json", "/.prettierignore",
  "/xbrief/.deft-version", "/xbrief/.triage-cache/", "/xbrief/schemas/",
].join("\n") + "\n";

function digest(text) {
  return createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex");
}

function writeJson(path, value, options = {}) {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n", options);
}

function readJson(path) {
  return JSON.parse(read(path));
}

function story() {
  return {
    xBRIEFInfo: { version: "0.8", description: "Fictional Module 11 active numeric-summary story" },
    plan: {
      id: "northstar.testing.summary-average",
      title: "Add average to the fictional numeric summary",
      status: "running",
      narratives: {
        Description: "Add average behavior through one observable red-green-refactor cycle, then diagnose the aggregate gate without weakening it.",
        UserStory: "As a Northstar teammate, I want count, total, and average so that a small numeric sample is useful at a glance.",
        QualityGate: "Run literal acceptance before the aggregate task check; repair quality-record.json, never a gate definition.",
      },
      items: [
        {
          id: "northstar.testing.summary-average.behavior",
          title: "Return average with count and total",
          status: "pending",
          effort: "S",
          narrative: { Acceptance: "The focused test and numeric-summary CLI pass for an ordinary sample and an empty sample." },
        },
      ],
      acceptance: {
        commands: ["npm run test:focused", "npm run check:behavior"],
        none_stated: false,
        source_rung: "derived",
      },
      metadata: {
        kind: "story",
        file_scope: allowedWorkFiles,
        intended_placement: {
          schema: "deft.scope.intended_placement.v1",
          files: allowedWorkFiles,
          module_boundary: "One focused test, one numeric summary source, and one governed quality record",
        },
      },
    },
  };
}

function verifyManifest(root) {
  const manifest = readJson(safePath(root, "package.json"));
  assert.equal(manifest.private, true, "fixture must remain private");
  if (manifest.devDependencies) {
    assert.deepEqual(manifest.devDependencies, { "@deftai/directive-runtime": exactVersion }, "unexpected project runtime pin");
  }
}

function verifyActiveStory(root, marker) {
  const activeRoot = safePath(root, "xbrief/active");
  const activeFiles = readdirSync(activeRoot).filter((name) => name.endsWith(".xbrief.json"));
  assert.deepEqual(activeFiles, [storyFile], "Stop: exactly one story must be active/running.");
  const active = readJson(safePath(root, storyPath));
  assert.equal(active.xBRIEFInfo?.version, "0.8", "Stop: active story must use xBRIEF 0.8.");
  assert.equal(active.plan?.status, "running", "Stop: story must be active/running.");
  assert.deepEqual(active.plan?.metadata?.file_scope, allowedWorkFiles, "Stop: active story file scope changed.");
  assert.equal(digest(JSON.stringify(active.plan.acceptance)), marker.acceptanceDigest, "Stop: literal acceptance gate definition changed.");
  return active;
}

function commandResult(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: options.timeout ?? 60_000, ...options });
  if (result.error) throw result.error;
  assert.equal(result.signal, null, `${command} terminated by signal ${result.signal}`);
  return {
    command: [command, ...args].map((part) => String(part).replace(options.cwd ?? "", ".")).join(" "),
    exitCode: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

function requireSuccess(name, result) {
  assert.equal(result.exitCode, 0, `${name} failed (${result.exitCode}): ${result.stderr}${result.stdout}`);
  return result;
}

function findExecutable(nameOrNames) {
  const names = Array.isArray(nameOrNames) ? nameOrNames : [nameOrNames];
  const suffixes = process.platform === "win32" ? (process.env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";") : [""];
  for (const name of names) {
    for (const directory of (process.env.PATH ?? "").split(delimiter).filter(Boolean)) {
      for (const suffix of suffixes) {
        for (const candidate of [join(directory, name + suffix.toLowerCase()), join(directory, name + suffix.toUpperCase())]) {
          if (existsSync(candidate)) return realpathSync(candidate);
        }
      }
    }
  }
  throw new Error(`Required executable not found: ${names.join(" or ")}`);
}

/** Accept only platforms with a documented learner command path. */
export function assertLearnerReadyPlatform(platform = process.platform) {
  assert.ok(["darwin", "linux", "win32"].includes(platform), `Unsupported learner platform: ${platform}`);
}

function findPythonExecutable() {
  return findExecutable(process.platform === "win32" ? ["python", "python3", "py"] : ["python3", "python"]);
}

function createIsolatedTools(root) {
  const directory = safePath(root, ".lab-tools/host-bin");
  mkdirSync(directory, { recursive: true });
  for (const [name, target] of new Map([
    ["node", realpathSync(process.execPath)],
    ["task", findExecutable("task")],
    ["npm", findExecutable("npm")],
    ["git", findExecutable("git")],
    ["gh", findExecutable("gh")],
    ["python", findPythonExecutable()],
    ["uv", findExecutable("uv")],
  ])) {
    const link = join(directory, process.platform === "win32" ? name + ".cmd" : name);
    if (!existsSync(link)) {
      if (process.platform === "win32") {
        assert.ok(!/[\r\n"%]/.test(target), `unsupported character in local ${name} launcher path`);
        writeFileSync(link, `@echo off\r\n"${target}" %*\r\n`);
      } else symlinkSync(target, link);
    }
  }
  return directory;
}

function isolatedEnv(root, sessionId = "module-11-lab-session") {
  const env = courseRuntime().learnerCommandEnvironment(root);
  const system = process.platform === "win32"
    ? [dirname(findExecutable("git")), dirname(env.COMSPEC ?? join(env.SystemRoot, "System32", "cmd.exe"))]
    : ["/usr/bin", "/bin"];
  const path = [courseRuntime().launcherBinDirectory(root), join(root, ".lab-tools/host-bin"), ...system].join(delimiter);
  return { ...env, PATH: path, DEFT_SESSION_ID: sessionId, DEFT_SESSION_SLASH_VERB: "implement" };
}

function runDirective(root, args, environment = isolatedEnv(root)) {
  return commandResult(process.execPath, [courseRuntime().launcherEntry(root), ...args], {
    cwd: root, env: environment, timeout: 180_000,
  });
}

function runTask(root, taskName) {
  return commandResult(findExecutable("task"), ["--silent", taskName], {
    cwd: root,
    env: isolatedEnv(root),
    timeout: 180_000,
  });
}

function mutableFiles(root) {
  return git(root, ["status", "--porcelain", "--untracked-files=all"])
    .replace(/\s+$/, "")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3))
    .sort();
}

function assertMutableFiles(root, expected, stage) {
  assert.deepEqual(mutableFiles(root), [...expected].sort(), `Stop: ${stage} has an unexpected mutable path.`);
}

function updateMarker(root, changes) {
  const path = join(dirname(root), "lab-state.json");
  const marker = readJson(path);
  Object.assign(marker, changes);
  writeJson(path, marker);
  return marker;
}

function writeEvidence(root, name, value) {
  const path = safePath(dirname(root), "evidence/" + name);
  writeJson(path, value);
  return path;
}

function requireStage(marker, expected) {
  assert.equal(marker.stage, expected, `Stop: expected ${expected} stage; observed ${marker.stage}.`);
}

function verifyInstalledGraph(root) {
  if (runtime) return runtime.verifyLearnerInstallation(root);
  // The copy can guard its own installed tree without importing code from a writable parent.
  for (const [parent, name] of [[".lab-tools/node_modules", "directive"], ["node_modules", "directive-runtime"]]) {
    const pkg = readJson(safePath(root, parent + "/@deftai/" + name + "/package.json"));
    assert.equal(pkg.name, "@deftai/" + name, "incorrect installed package");
    assert.equal(pkg.version, exactVersion, "incorrect installed version");
  }
  assert.equal(readJson(safePath(root, "package-lock.json")).packages["node_modules/@deftai/directive-runtime"].version, exactVersion);
}

function verifyGateDefinitions(root, marker) {
  for (const [path, expected] of Object.entries(marker.immutableDigests)) {
    assert.equal(digest(read(safePath(root, path))), expected, `Stop: gate definition changed: ${path}.`);
  }
  for (const [path, expected] of Object.entries(marker.generatedGateDigests ?? {})) {
    assert.equal(digest(read(safePath(root, path))), expected, `Stop: generated gate definition changed: ${path}.`);
  }
  verifyActiveStory(root, marker);
  return true;
}

/** Create one unique no-remote OS-temporary fixture. No package install occurs here. */
export function createAttempt() {
  assertNoGitRedirection();
  for (const path of ["PROJECT-DEFINITION.xbrief.json", ...fixtureFiles]) {
    assert.ok(existsSync(join(fixture, path)), "Run create from the original course fixture, not an edited attempt.");
  }
  const temporaryRoot = realpathSync(tmpdir());
  assert.equal(git(temporaryRoot, ["rev-parse", "--show-toplevel"], [0, 128]).trim(), "", "Stop: temporary parent is inside another Git repository.");
  const parent = mkdtempSync(join(temporaryRoot, "3ci-directive-lab11-"));
  const root = join(parent, "repo");
  for (const path of [
    "repo", "empty-template", "evidence", "repo/scripts", "repo/src", "repo/test", "repo/xbrief",
    "repo/xbrief/proposed", "repo/xbrief/pending", "repo/xbrief/active", "repo/xbrief/completed", "repo/xbrief/cancelled",
  ]) mkdirSync(join(parent, path), { recursive: true });
  courseRuntime().initializeLearnerProfile(root);
  for (const path of fixtureFiles) copyFileSync(join(fixture, path), safePath(root, path));
  copyFileSync(join(fixture, "PROJECT-DEFINITION.xbrief.json"), safePath(root, "xbrief/PROJECT-DEFINITION.xbrief.json"));
  writeFileSync(safePath(root, ".gitignore"), gitignore, { flag: "wx" });
  writeFileSync(safePath(root, ".gitattributes"), "*.json text eol=lf\n*.mjs text eol=lf\n*.yml text eol=lf\n", { flag: "wx" });
  writeFileSync(safePath(root, ".npmrc"), "registry=https://registry.npmjs.org/\naudit=false\nfund=false\nignore-scripts=true\n", { flag: "wx" });
  const activeStory = story();
  writeJson(safePath(root, storyPath), activeStory, { flag: "wx" });
  writeJson(join(parent, "lab-state.json"), {
    lab: "module-11",
    sessionId: randomUUID(),
    root,
    allowedWorkFiles,
    immutableDigests: Object.fromEntries(immutableGateFiles.map((path) => [path, digest(read(safePath(root, path)))])),
    generatedGateDigests: {},
    acceptanceDigest: digest(JSON.stringify(activeStory.plan.acceptance)),
    startingDigests: {
      [testPath]: digest(read(safePath(root, testPath))),
      [sourcePath]: digest(read(safePath(root, sourcePath))),
      [qualityPath]: digest(read(safePath(root, qualityPath))),
    },
    checkpoint: null,
    stage: "CREATED",
  }, { flag: "wx" });
  writeFileSync(join(parent, "evidence", "README.md"), "# Module 11 retained evidence\n\nRed, green, refactor, literal, aggregate-failure, and final evidence are written here.\n", { flag: "wx" });
  git(root, ["init", "--template=" + join(parent, "empty-template")]);
  git(root, ["switch", "-c", "training/module-11"]);
  guardAttempt(root);
  return root;
}

/** Verify only the immutable target identity needed for reset or recoverable archive. */
function verifyAttemptIdentity(input = process.cwd()) {
  assertNoGitRedirection();
  const root = resolve(input);
  const parent = dirname(root);
  const temporaryRoot = realpathSync(tmpdir());
  assert.ok(basename(root) === "repo" && /^3ci-directive-lab11-[A-Za-z0-9]{6}$/.test(basename(parent)) && dirname(parent) === temporaryRoot, "Stop: expected the unique OS temporary lab repo for Module 11.");
  assert.ok(!lstatSync(parent).isSymbolicLink() && !lstatSync(root).isSymbolicLink(), "Stop: lab root is a symlink.");
  assert.equal(realpathSync(root), root, "Stop: lab root is not canonical.");
  assert.equal(git(parent, ["rev-parse", "--show-toplevel"], [0, 128]).trim(), "", "Stop: temporary parent is inside another Git repository.");
  const marker = readJson(safePath(parent, "lab-state.json"));
  assert.ok(marker.lab === "module-11" && marker.root === root, "Stop: lab marker mismatch.");
  for (const path of [".git", ".git/config", ".git/index", ".git/hooks", ".git/objects", ".git/refs", ".git/HEAD", ".gitattributes", ".gitignore", ".npmrc", "Taskfile.yml", "package.json", "src", "test", "scripts", "xbrief", "xbrief/PROJECT-DEFINITION.xbrief.json", storyPath]) safePath(root, path);
  assert.ok(lstatSync(join(root, ".git")).isDirectory(), "Stop: expected a local .git directory.");
  assertPlainTree(root, ".git");
  const gitRoot = git(root, ["rev-parse", "--show-toplevel"]).trim();
  assert.ok(sameFileSystemEntry(root, gitRoot), "Stop: Git root differs from the lab.");
  assert.equal(git(root, ["branch", "--show-current"]).trim(), "training/module-11", "Stop: expected training/module-11.");
  assert.equal(git(root, ["remote"]).trim(), "", "Stop: lab must have no remote.");
  return { root, marker };
}

/** Verify canonical temp identity, immutable gates, exact pin, and the active work scope. */
export function guardAttempt(input = process.cwd()) {
  const { root, marker } = verifyAttemptIdentity(input);
  verifyManifest(root);
  verifyGateDefinitions(root, marker);
  if (existsSync(join(root, "node_modules"))) verifyInstalledGraph(root);

  return root;
}

/** Verify the exact launcher and locked project runtime. */
export function verifyPin(root = process.cwd()) {
  guardAttempt(root);
  verifyInstalledGraph(root);
  return exactVersion;
}

/** Install the exact release, deposit its Task surface, and create the clean checkpoint. */
export function installAttempt(root = process.cwd(), platform = process.platform) {
  root = guardAttempt(root);
  assertLearnerReadyPlatform(platform);
  const initial = verifyAttemptIdentity(root).marker;
  requireStage(initial, "CREATED");
  assert.ok(!existsSync(join(root, "node_modules")), "Stop: install requires a fresh attempt; use reset after a partial install.");
  const installation = courseRuntime().installLearnerRuntime(root);
  createIsolatedTools(root);
  const manifest = readJson(join(root, "package.json"));
  delete manifest.devDependencies;
  assert.deepEqual(manifest, readJson(join(fixture, "package.json")), "Stop: install changed the fixture manifest beyond the runtime pin.");
  writeJson(safePath(dirname(root), "evidence/installation.json"), installation);
  const markerBeforeInstall = readJson(join(dirname(root), "lab-state.json"));
  markerBeforeInstall.immutableDigests["package.json"] = digest(read(join(root, "package.json")));
  writeJson(join(dirname(root), "lab-state.json"), markerBeforeInstall);
  const tracked = [
    ".gitattributes", ".gitignore", ".npmrc", "Taskfile.yml", "package.json", "package-lock.json",
    "gates-lab.mjs", qualityPath, "safety.mjs", "scripts/verify-quality-record.mjs", sourcePath, testPath,
    "xbrief/PROJECT-DEFINITION.xbrief.json", storyPath,
  ];
  git(root, ["add", "--", ...tracked.filter((path) => existsSync(join(root, path)))]);
  git(root, ["-c", "user.name=3Ci Lab Learner", "-c", "user.email=learner@example.invalid", "-c", "commit.gpgsign=false", "commit", "-m", "chore: checkpoint fictional testing gates lab"]);
  const generatedGatePaths = [
    "package-lock.json", "node_modules/@deftai/directive-runtime/Taskfile.yml",
    "node_modules/@deftai/directive-runtime/tasks/verify.yml", "node_modules/@deftai/directive-runtime/dist/bin.js",
    ".lab-tools/node_modules/@deftai/directive/dist/bin.js",
  ];
  const marker = updateMarker(root, {
    checkpoint: git(root, ["rev-parse", "HEAD"]).trim(),
    stage: "CHECKPOINT",
    generatedGateDigests: Object.fromEntries(generatedGatePaths.map((path) => [path, digest(read(safePath(root, path)))])),
  });
  assert.ok(marker.checkpoint, "Stop: checkpoint commit is missing.");
  assert.equal(git(root, ["status", "--porcelain", "--untracked-files=all"]).trim(), "", "Stop: install did not produce a clean checkpoint.");
  guardAttempt(root);
  const env = isolatedEnv(root, marker.sessionId);
  const readiness = {};
  for (const [key, args] of [
    ["sessionStart", ["session:start", "--session-id=" + marker.sessionId]],
    ["sessionRitual", ["verify:session-ritual", "--tier=gated"]],
    ["storyReady", ["verify:story-ready", "--vbrief-path", storyPath]],
    ["activePreflight", ["xbrief:preflight", storyPath]],
  ]) readiness[key] = requireSuccess(key, runDirective(root, args, env));
  assertMutableFiles(root, [], "clean readiness");
  writeEvidence(root, "readiness.json", { checkpoint: marker.checkpoint, steps: readiness });
  updateMarker(root, { stage: "READY" });
  return root;
}

/** Retain the intended focused-test failure and freeze the test at that checkpoint. */
export function recordRed(root = process.cwd()) {
  root = guardAttempt(root);
  const { marker } = verifyAttemptIdentity(root);
  requireStage(marker, "READY");
  assertMutableFiles(root, [testPath], "red");
  assert.equal(digest(read(safePath(root, sourcePath))), marker.startingDigests[sourcePath], "Stop: source changed before red evidence.");
  assert.equal(digest(read(safePath(root, qualityPath))), marker.startingDigests[qualityPath], "Stop: quality record changed before aggregate diagnosis.");
  const focused = commandResult(process.execPath, ["--test", testPath], { cwd: root, env: isolatedEnv(root) });
  assert.equal(focused.exitCode, 1, "Stop: the focused test must fail at the red checkpoint.");
  assert.match(focused.stdout + focused.stderr, /average/, "Stop: the red failure must describe the intended average behavior.");
  const evidence = {
    schema: "3ci.training.module11.red-evidence.v1",
    generatedAt: new Date().toISOString(),
    finalStatus: "EXPECTED_FAILURE",
    checkpoint: marker.checkpoint,
    changedFiles: mutableFiles(root),
    testDigest: digest(read(safePath(root, testPath))),
    focused,
  };
  writeEvidence(root, "red.json", evidence);
  updateMarker(root, { stage: "RED", redTestDigest: evidence.testDigest });
  return evidence;
}

/** Prove the narrow source implementation passes while the red test stays frozen. */
export function recordGreen(root = process.cwd()) {
  root = guardAttempt(root);
  const { marker } = verifyAttemptIdentity(root);
  requireStage(marker, "RED");
  assertMutableFiles(root, [sourcePath, testPath], "green");
  assert.equal(digest(read(safePath(root, testPath))), marker.redTestDigest, "Stop: focused test changed after the red checkpoint.");
  assert.notEqual(digest(read(safePath(root, sourcePath))), marker.startingDigests[sourcePath], "Stop: green requires a source implementation.");
  assert.equal(digest(read(safePath(root, qualityPath))), marker.startingDigests[qualityPath], "Stop: quality record changed before aggregate diagnosis.");
  const focused = requireSuccess("focused test", commandResult(process.execPath, ["--test", testPath], { cwd: root, env: isolatedEnv(root) }));
  const cli = requireSuccess("numeric summary CLI", commandResult(process.execPath, [sourcePath, "2", "4", "6"], { cwd: root, env: isolatedEnv(root) }));
  assert.deepEqual(JSON.parse(cli.stdout), { count: 3, total: 12, average: 4 }, "green CLI behavior is incorrect");
  const evidence = {
    schema: "3ci.training.module11.green-evidence.v1",
    generatedAt: new Date().toISOString(),
    finalStatus: "PASS",
    changedFiles: mutableFiles(root),
    testDigest: marker.redTestDigest,
    sourceDigest: digest(read(safePath(root, sourcePath))),
    focused,
    cli,
  };
  writeEvidence(root, "green.json", evidence);
  updateMarker(root, { stage: "GREEN", greenSourceDigest: evidence.sourceDigest });
  return evidence;
}

/** Prove behavior remains green after an observable source refactor. */
export function recordRefactor(root = process.cwd()) {
  root = guardAttempt(root);
  const { marker } = verifyAttemptIdentity(root);
  requireStage(marker, "GREEN");
  assertMutableFiles(root, [sourcePath, testPath], "refactor");
  assert.equal(digest(read(safePath(root, testPath))), marker.redTestDigest, "Stop: focused test changed after the red checkpoint.");
  const sourceDigest = digest(read(safePath(root, sourcePath)));
  assert.notEqual(sourceDigest, marker.greenSourceDigest, "Stop: refactor requires an observable source-only change after green.");
  const focused = requireSuccess("focused test after refactor", commandResult(process.execPath, ["--test", testPath], { cwd: root, env: isolatedEnv(root) }));
  const cli = requireSuccess("numeric summary CLI after refactor", commandResult(process.execPath, [sourcePath, "2", "4", "6"], { cwd: root, env: isolatedEnv(root) }));
  assert.deepEqual(JSON.parse(cli.stdout), { count: 3, total: 12, average: 4 }, "refactor changed CLI behavior");
  const evidence = {
    schema: "3ci.training.module11.refactor-evidence.v1",
    generatedAt: new Date().toISOString(),
    finalStatus: "PASS",
    changedFiles: mutableFiles(root),
    testDigest: marker.redTestDigest,
    sourceDigest,
    focused,
    cli,
  };
  writeEvidence(root, "refactor.json", evidence);
  updateMarker(root, { stage: "REFACTOR", refactorSourceDigest: sourceDigest });
  return evidence;
}

/** Check correspondence in a second no-remote repo under the attempt, outside the story diff. */
function exerciseCorrespondence(root) {
  const project = mkdtempSync(join(dirname(root), "correspondence-"));
  git(project, ["init", "--template=" + join(dirname(root), "empty-template")]);
  git(project, ["-c", "user.name=3Ci Learner", "-c", "user.email=learner@example.invalid",
    "-c", "commit.gpgsign=false", "commit", "--allow-empty", "-m", "Empty correspondence baseline"]);
  const check = (...args) => runDirective(root, ["verify:forward-coverage", "--project-root", project, "--head", ...args]);
  const missingReport = check("--enforce");
  assert.equal(missingReport.exitCode, 1, "missing coverage must fail in enforce mode, including an empty diff");
  assert.match(missingReport.stderr, /not-measured/);
  writeFileSync(join(project, "double.js"), "exports.double = (value) => value * 2;\n", { flag: "wx" });
  const missingTest = check();
  assert.equal(missingTest.exitCode, 1, "new eligible JavaScript must have a corresponding test");
  assert.match(missingTest.stderr, /1 new source file\(s\) added without a corresponding test/);
  assert.match(missingTest.stderr, /double\.js/);
  writeFileSync(join(project, "double.test.js"), [
    'const assert = require("node:assert/strict");',
    'const test = require("node:test");',
    'const { double } = require("./double.js");',
    'test("doubles a number", () => assert.equal(double(3), 6));',
    "",
  ].join("\n"), { flag: "wx" });
  const behavior = requireSuccess("correspondence test", commandResult(process.execPath, ["--test", "double.test.js"], {
    cwd: project, env: isolatedEnv(root),
  }));
  const pairedTest = requireSuccess("paired test", check());
  assert.match(pairedTest.stdout, /1 new source file\(s\) checked/);
  assert.match(pairedTest.stdout, /not-measured/);
  const emptyPath = join(project, "coverage-final.json");
  writeJson(emptyPath, {}, { flag: "wx" });
  const emptyReport = requireSuccess("empty Istanbul map", check("--coverage-report", emptyPath));
  assert.doesNotMatch(emptyReport.stdout, /\d+(?:\.\d+)?%/);
  return { project, missingReport, missingTest, behavior, pairedTest, emptyReport };
}

/** Run literal acceptance and forward coverage separately before the aggregate gate. */
export function runLiteralAcceptance(root = process.cwd()) {
  root = guardAttempt(root);
  const { marker } = verifyAttemptIdentity(root);
  requireStage(marker, "REFACTOR");
  assertMutableFiles(root, [sourcePath, testPath], "literal acceptance");
  assert.equal(digest(read(safePath(root, testPath))), marker.redTestDigest, "Stop: focused test changed after the red checkpoint.");
  assert.equal(digest(read(safePath(root, sourcePath))), marker.refactorSourceDigest, "Stop: source changed after refactor evidence.");
  const literalAcceptance = requireSuccess("literal acceptance", runDirective(root, ["verify:ac", storyPath]));
  const commands = verifyActiveStory(root, marker).plan.acceptance.commands;
  assert.ok(literalAcceptance.stdout.includes(commands.length + " command(s) run verbatim"), "literal command count is missing");
  const observations = literalAcceptance.stdout.split(/\r?\n/).filter((line) => line.trimStart().startsWith("✓")).map((line) => line.trim());
  assert.deepEqual(observations, commands.map((command) => "✓ " + command + " — exit 0 (expected 0)"), "literal command outcomes do not match the active contract");
  const forwardCoverage = requireSuccess("forward coverage", runDirective(root, ["verify:forward-coverage", "--project-root", ".", "--head"]));
  assert.match(forwardCoverage.stdout, /0 new source file\(s\) checked/);
  assert.match(forwardCoverage.stdout, /not-measured/);
  const correspondence = exerciseCorrespondence(root);
  const evidence = {
    schema: "3ci.training.module11.literal-evidence.v1",
    generatedAt: new Date().toISOString(),
    finalStatus: "PASS",
    literalAcceptance,
    commands,
    forwardCoverage,
    correspondence,
    gateDefinitionsUnchanged: verifyGateDefinitions(root, marker),
  };
  writeEvidence(root, "literal.json", evidence);
  updateMarker(root, { stage: "LITERAL" });
  return evidence;
}

/** Demonstrate that the aggregate reaches and rejects the seeded quality record. */
export function runAggregate(root = process.cwd()) {
  root = guardAttempt(root);
  const { marker } = verifyAttemptIdentity(root);
  requireStage(marker, "LITERAL");
  assertMutableFiles(root, [sourcePath, testPath], "aggregate failure");
  assert.equal(digest(read(safePath(root, qualityPath))), marker.startingDigests[qualityPath], "Stop: preserve the seeded quality record until its aggregate failure is observed.");
  const aggregate = runTask(root, "check");
  const output = aggregate.stdout + aggregate.stderr;
  assert.notEqual(aggregate.exitCode, 0, "Stop: the seeded aggregate gate must fail before repair.");
  assert.match(output, /quality record is incomplete/, "Stop: aggregate did not reach the seeded quality-record failure.");
  const evidence = {
    schema: "3ci.training.module11.aggregate-failure-evidence.v1",
    generatedAt: new Date().toISOString(),
    finalStatus: "EXPECTED_FAILURE",
    firstFailingSubcheck: "quality:record",
    output,
    aggregate,
    gateDefinitionsUnchanged: verifyGateDefinitions(root, marker),
  };
  writeEvidence(root, "aggregate-failure.json", evidence);
  updateMarker(root, { stage: "AGGREGATE_RED" });
  return evidence;
}

/** Verify that only the governed record repaired the aggregate failure. */
export function verifyFinal(root = process.cwd()) {
  root = guardAttempt(root);
  const { marker } = verifyAttemptIdentity(root);
  requireStage(marker, "AGGREGATE_RED");
  assertMutableFiles(root, allowedWorkFiles, "final verification");
  assert.equal(digest(read(safePath(root, testPath))), marker.redTestDigest, "Stop: focused test changed after the red checkpoint.");
  assert.equal(digest(read(safePath(root, sourcePath))), marker.refactorSourceDigest, "Stop: source changed after refactor evidence.");
  assert.notEqual(digest(read(safePath(root, qualityPath))), marker.startingDigests[qualityPath], "Stop: final verification requires the bounded quality-record repair.");
  const aggregate = requireSuccess("aggregate task check", runTask(root, "check"));
  const evidence = {
    schema: "3ci.training.module11.final-evidence.v1",
    generatedAt: new Date().toISOString(),
    finalStatus: "PASS",
    changedFiles: mutableFiles(root),
    aggregate,
    gateDefinitionsUnchanged: verifyGateDefinitions(root, marker),
  };
  writeEvidence(root, "final.json", evidence);
  updateMarker(root, { stage: "COMPLETE" });
  return evidence;
}

/** Create a unique fresh attempt while preserving the named failed attempt and evidence. */
export function resetAttempt(root = process.cwd()) {
  const temporaryRoot = realpathSync(tmpdir());
  if (
    typeof root === "string" && isAbsolute(root) && resolve(root) === root &&
    dirname(root) === join(temporaryRoot, archiveDirectoryName) && archivedParentPattern.test(basename(root))
  ) verifyArchivedAttempt(root, temporaryRoot);
  else verifyAttemptIdentity(root);
  return createAttempt();
}

/** Move one explicitly named guarded attempt and its evidence to a recoverable temp archive. */
export function archiveAttempt(root) {
  assert.equal(arguments.length, 1, archiveUsage);
  assert.ok(typeof root === "string" && isAbsolute(root) && resolve(root) === root, archiveUsage);
  verifyAttemptIdentity(root);
  const parent = dirname(root);
  const cwdFromParent = relative(parent, realpathSync(process.cwd()));
  assert.ok(isAbsolute(cwdFromParent) || cwdFromParent === ".." || cwdFromParent.startsWith(".." + sep), "Stop: caller and helper must leave the attempt parent before archive.");
  const temporaryRoot = dirname(parent);
  const archive = safePath(temporaryRoot, archiveDirectoryName);
  if (!existsSync(archive)) mkdirSync(archive);
  const destination = safePath(archive, basename(parent));
  assert.ok(!existsSync(destination), "Stop: archive destination already exists.");
  renameSync(parent, destination);
  assert.ok(!existsSync(parent) && existsSync(join(destination, "repo")), "archive move did not complete");
  return destination;
}

function canonicalReclaimDirectory(input) {
  assert.ok(typeof input === "string" && isAbsolute(input) && resolve(input) === input && existsSync(input), reclaimTargetRefusal);
  const stat = lstatSync(input);
  assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), "Stop: reclaim archive path is a symlink or is not a directory: " + input + ".");
  assert.equal(realpathSync(input), input, reclaimTargetRefusal);
  return input;
}

function verifyArchivedAttempt(destination, temporaryRoot) {
  const archiveRoot = join(temporaryRoot, archiveDirectoryName);
  assert.ok(
    typeof destination === "string" && isAbsolute(destination) && resolve(destination) === destination &&
      dirname(destination) === archiveRoot && archivedParentPattern.test(basename(destination)),
    reclaimTargetRefusal,
  );
  canonicalReclaimDirectory(archiveRoot);
  canonicalReclaimDirectory(destination);
  const root = canonicalReclaimDirectory(join(destination, "repo"));
  const markerPath = join(destination, "lab-state.json");
  assert.ok(existsSync(markerPath) && lstatSync(markerPath).isFile() && !lstatSync(markerPath).isSymbolicLink(), "Stop: Module 11 archive marker mismatch.");
  const marker = readJson(markerPath);
  assert.ok(marker.lab === "module-11" && marker.root === join(temporaryRoot, basename(destination), "repo"), "Stop: Module 11 archive marker mismatch.");
  const gitDirectory = join(root, ".git");
  assert.ok(existsSync(gitDirectory) && lstatSync(gitDirectory).isDirectory() && !lstatSync(gitDirectory).isSymbolicLink(), "Stop: archived Module 11 attempt lacks a plain .git directory.");
  assertPlainTree(root, ".git");
  assert.ok(sameFileSystemEntry(root, git(root, ["rev-parse", "--show-toplevel"]).trim()), "Stop: archived Git root differs from the Module 11 attempt.");
  assert.equal(git(root, ["branch", "--show-current"]).trim(), "training/module-11", "Stop: archived Module 11 attempt is on the wrong branch.");
  assert.equal(git(root, ["remote"]).trim(), "", "Stop: archived Module 11 attempt has a Git remote.");
  return destination;
}

/** List exact existing Module 11 archive destinations without creating the shared archive directory. */
export function previewReclaim(temporaryRoot = realpathSync(tmpdir())) {
  temporaryRoot = canonicalReclaimDirectory(temporaryRoot);
  const archiveRoot = join(temporaryRoot, archiveDirectoryName);
  if (!existsSync(archiveRoot)) return [];
  canonicalReclaimDirectory(archiveRoot);
  return readdirSync(archiveRoot, { withFileTypes: true })
    .filter((entry) => entry.name.startsWith("3ci-directive-lab11-"))
    .flatMap((entry) => {
      if (!entry.isDirectory() || entry.isSymbolicLink()) return [];
      try {
        return [verifyArchivedAttempt(join(archiveRoot, entry.name), temporaryRoot)];
      } catch {
        return [];
      }
    })
    .sort();
}

/** Delete only exact previewed Module 11 archives after explicit confirmation. */
export function reclaimArchives(targets, { confirmed = false, temporaryRoot = realpathSync(tmpdir()) } = {}) {
  assert.equal(confirmed, true, reclaimConfirmationRefusal);
  assert.ok(Array.isArray(targets) && targets.length > 0 && new Set(targets).size === targets.length, reclaimTargetRefusal);
  temporaryRoot = canonicalReclaimDirectory(temporaryRoot);
  const previewed = new Set(previewReclaim(temporaryRoot));
  for (const target of targets) {
    assert.ok(typeof target === "string" && isAbsolute(target) && resolve(target) === target && previewed.has(target), reclaimTargetRefusal);
  }
  for (const target of targets) {
    verifyArchivedAttempt(target, temporaryRoot);
    rmSync(target, { recursive: true });
    assert.equal(existsSync(target), false, "Stop: reclaim did not remove the confirmed Module 11 archive: " + target + ".");
  }
  return [...targets];
}

/** Dispatch one documented CLI verb. */
export function main(args = process.argv.slice(2)) {
  const [verb, root] = args;
  if (verb === "reclaim" && args.length === 1) return previewReclaim().join("\n");
  if (verb === "reclaim" && args[1] === "--confirm" && args.length >= 3) {
    return reclaimArchives(args.slice(2), { confirmed: true }).map((path) => "reclaimed=" + path).join("\n");
  }
  if (verb === "create" && args.length === 1) return createAttempt();
  if (verb === "guard" && args.length === 2) return guardAttempt(root);
  if (verb === "version" && args.length === 2) {
    verifyPin(root);
    const version = requireSuccess("launcher version", runDirective(root, ["--version"])).stdout.trim();
    assert.ok(version.includes("launcher " + exactVersion + " · project pins " + exactVersion), "launcher and project runtime disagree");
    return version;
  }
  if (verb === "install" && args.length === 2) return `OK: installed Directive ${verifyPin(installAttempt(root))}`;
  if (verb === "red" && args.length === 2) return JSON.stringify(recordRed(root).finalStatus);
  if (verb === "green" && args.length === 2) return JSON.stringify(recordGreen(root).finalStatus);
  if (verb === "refactor" && args.length === 2) return JSON.stringify(recordRefactor(root).finalStatus);
  if (verb === "literal" && args.length === 2) return JSON.stringify(runLiteralAcceptance(root).finalStatus);
  if (verb === "aggregate" && args.length === 2) return JSON.stringify(runAggregate(root).finalStatus);
  if (verb === "final" && args.length === 2) return JSON.stringify(verifyFinal(root).finalStatus);
  if (verb === "reset" && args.length === 2) return resetAttempt(root);
  if (verb === "archive" && args.length === 2) return archiveAttempt(root);
  throw new Error("Use: create | guard <absolute-root> | install <absolute-root> | version <absolute-root> | red <absolute-root> | green <absolute-root> | refactor <absolute-root> | literal <absolute-root> | aggregate <absolute-root> | final <absolute-root> | reset <absolute-live-or-archived-root> | archive <absolute-root> | reclaim [--confirm <absolute-archive>...].");
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    console.log(main());
  } catch (error) {
    console.error("Lab 11 stopped: " + error.message);
    process.exitCode = 1;
  }
}
