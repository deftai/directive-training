import assert from "node:assert/strict";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertNoGitRedirection, assertPlainTree, git, safePath } from "./safety.mjs";

const fixture = dirname(fileURLToPath(import.meta.url));
const builtinRuntime = "labs/fixtures/learner-runtime.mjs";
const sharedRuntime = basename(fixture) === "repo"
  ? safePath(fixture, builtinRuntime)
  : resolve(fixture, "../learner-runtime.mjs");
const { initializeLearnerProfile, installLearnerRuntime, launcherEntry, learnerCommandEnvironment,
  learnerVersion, verifyLearnerInstallation } = await import(pathToFileURL(sharedRuntime));
const read = (path) => readFileSync(path, "utf8");
const sourcePath = "xbrief/PROJECT-DEFINITION.xbrief.json";
const mapPath = ".planning/codebase/MAP.md";
const finalPurpose = "Normalize and validate fictional stop codes.";
const sourceAttributes = "/xbrief/PROJECT-DEFINITION.xbrief.json text eol=lf\n";
const tracked = [".gitattributes", ".gitignore", ".npmrc", "package.json", "package-lock.json", "projection-lab.mjs", "safety.mjs", "src/stop-code.js", sourcePath, builtinRuntime];
const ignorePaths = ["node_modules/example", ".npm-cache/example", ".planning/codebase/MAP.md", ".lab-home/example", ".lab-tools/example", ".deft-cache/example", "xbrief/.triage-cache/example", "USER.md", ".deft/USER.md"];
const archiveUsage = "Archive requires exactly one explicit absolute canonical lab root: archive <root>. Run the original course helper from outside the attempt parent.";
const reclaimConfirmationRefusal = "Stop: reclaim apply requires explicit confirmation. Run reclaim to preview exact archive paths, then pass --confirm followed by only those paths.";
const reclaimTargetRefusal = "Stop: reclaim accepts only exact absolute canonical Module 5 archive destinations printed by the current preview.";
const archiveDirectoryName = "3ci-directive-lab-archive";
const archivedParentPattern = /^3ci-directive-lab05-[A-Za-z0-9]{6}$/;

// cmd-shim@8.0.0, #!/usr/bin/env node, exact ../@deftai/directive/dist/bin.js target.
// Independently generated reference programs: scripts/fixtures/windows-directive-shims.json.
// A different npm format must be reviewed, not accepted by a substring match.
const windowsShimHashes = {
  "": "d98e2f6dad8e55bdd041ae5b984e7c391233496197d1d33dd0a591774b15a195",
  ".cmd": "d78eb4d2fe7eab9d7c5928da0bdbe12f77ee4c6a108f8a2805d544c0c096a02d",
};

/**
 * Verify local launcher identity without executing it.
 * @param {string} root Canonical fixture root.
 * @param {string} platform Node platform; injectable for cross-platform contract tests.
 * @returns {void}
 * @throws {Error} If the target or launcher identity is missing, unsafe, or unrecognized.
 */
export function verifyLocalBinary(root, platform = process.platform) {
  safePath(root, ".lab-tools/node_modules/.bin");
  const expected = safePath(root, ".lab-tools/node_modules/@deftai/directive/dist/bin.js");
  assert.ok(lstatSync(expected).isFile(), "Stop: CLI target must be a regular file.");
  if (platform !== "win32") {
    assert.equal(realpathSync.native(join(root, ".lab-tools/node_modules/.bin/directive")), expected, "Stop: local CLI link must resolve to this attempt's installed Directive.");
    return;
  }
  // npm shims prefer a colocated Node executable; cmd also searches the current directory.
  for (const folder of [root, join(root, ".lab-tools/node_modules/.bin")]) {
    assert.ok(!readdirSync(folder).some((name) => /^node(?:\.|$)/i.test(name)), "Stop: local Node interpreter would shadow the configured runtime.");
  }
  assert.equal(lstatSync(join(root, ".lab-tools/node_modules/.bin/directive.ps1"), { throwIfNoEntry: false }), undefined, "Stop: unexpected PowerShell launcher.");
  for (const [suffix, hash] of Object.entries(windowsShimHashes)) {
    const launcher = safePath(root, ".lab-tools/node_modules/.bin/directive" + suffix);
    assert.ok(lstatSync(launcher).isFile(), "Stop: CLI launcher must be a regular file.");
    const digest = createHash("sha256").update(read(launcher).replace(/\r\n/g, "\n")).digest("hex");
    assert.equal(digest, hash, "Stop: unrecognized npm shim directive" + suffix + "; preserve the attempt and report the npm version. Do not bypass launcher validation.");
  }
}

/** Create a new no-remote OS-temp fixture; return its root or throw without removing failed state. */
export function createAttempt() {
  assertNoGitRedirection();
  assert.ok(existsSync(join(fixture, "PROJECT-DEFINITION.xbrief.json")), "Run create from the original course fixture, not an edited attempt.");
  const temporaryRoot = realpathSync.native(tmpdir());
  assert.equal(git(temporaryRoot, ["rev-parse", "--show-toplevel"], [0, 128]).trim(), "", "Stop: temporary parent is inside another Git repository.");
  const parent = mkdtempSync(join(temporaryRoot, "3ci-directive-lab05-"));
  const root = join(parent, "repo");
  for (const path of ["repo", "empty-template", "repo/src", "repo/labs", "repo/labs/fixtures", "repo/xbrief", "repo/.planning", "repo/.planning/codebase"]) mkdirSync(join(parent, path));
  for (const folder of ["proposed", "pending", "active", "completed", "cancelled"]) mkdirSync(join(root, "xbrief", folder));
  for (const [from, to] of [
    ["package.json", "package.json"], ["PROJECT-DEFINITION.xbrief.json", sourcePath],
    ["stop-code.js", "src/stop-code.js"], ["projection-lab.mjs", "projection-lab.mjs"], ["safety.mjs", "safety.mjs"],
  ]) writeFileSync(safePath(root, to), read(safePath(fixture, from)).replace(/\r\n/g, "\n"), { flag: "wx" });
  assert.equal(JSON.parse(read(join(root, "package.json"))).directiveTraining.migrationTarget, learnerVersion, "fixture and published learner target must agree");
  writeFileSync(safePath(root, builtinRuntime), read(sharedRuntime).replace(/\r\n/g, "\n"), { flag: "wx" });
  initializeLearnerProfile(root);
  // Normalize the source in Git as well, including ordinary CRLF edits after checkpoint.
  writeFileSync(safePath(root, ".gitattributes"), sourceAttributes, { flag: "wx" });
  writeFileSync(safePath(root, ".gitignore"), "/node_modules/\n/.npm-cache/\n/.planning/\n/.lab-tools/\n/.lab-home/\n/.deft/USER.md\n/.deft-cache/\n/xbrief/.triage-cache/\n/USER.md\n", { flag: "wx" });
  writeFileSync(safePath(root, ".npmrc"), "registry=https://registry.npmjs.org/\naudit=false\nfund=false\nignore-scripts=true\n", { flag: "wx" });
  const seedHashes = {};
  for (const path of tracked.filter((name) => name !== "package-lock.json")) {
    seedHashes[path] = createHash("sha256").update(readFileSync(join(root, path))).digest("hex");
  }
  const initialSource = JSON.parse(read(join(root, sourcePath)));
  writeFileSync(join(parent, "lab-state.json"), JSON.stringify({ lab: "module-05", root, initialSource, seedHashes, learnerVersion }, null, 2) + "\n", { flag: "wx" });
  writeFileSync(join(parent, "evidence.md"), "# Lab 5 evidence\n\nRecord commands, exits, reasoning, reset, and archive paths here.\n", { flag: "wx" });
  git(root, ["init", "--template=" + join(parent, "empty-template")]);
  git(root, ["switch", "-c", "training/module-05"]);
  guardAttempt(root);
  return root;
}

/** Verify immutable path, marker, Git-root, branch, and no-remote identity without trusting install health. */
function verifyAttemptIdentity(input = process.cwd()) {
  assertNoGitRedirection();
  const root = resolve(input);
  const parent = dirname(root);
  const temporaryRoot = realpathSync.native(tmpdir());
  assert.ok(basename(root) === "repo" && /^3ci-directive-lab05-[A-Za-z0-9]{6}$/.test(basename(parent)) && dirname(parent) === temporaryRoot, "Stop: expected the unique OS-temporary lab repo.");
  assert.ok(!lstatSync(parent).isSymbolicLink() && !lstatSync(root).isSymbolicLink(), "Stop: lab root is a symlink.");
  assert.equal(realpathSync.native(root), root, "Stop: lab root is not canonical.");
  assert.equal(git(parent, ["rev-parse", "--show-toplevel"], [0, 128]).trim(), "", "Stop: temporary parent is inside another Git repository.");
  const marker = JSON.parse(read(safePath(parent, "lab-state.json")));
  assert.ok(marker.lab === "module-05" && marker.root === root, "Stop: lab marker mismatch.");
  for (const path of [
    ".git", ".git/config", ".git/index", ".git/hooks", ".git/objects", ".git/refs", ".git/HEAD",
    ".gitattributes", "xbrief/.gitattributes", ".gitignore", ".npmrc", "package.json", "package-lock.json",
    "projection-lab.mjs", "safety.mjs", "src/stop-code.js", sourcePath, mapPath, builtinRuntime, "node_modules", ".npm-cache", ".lab-tools", ".lab-home",
  ]) safePath(root, path);
  assert.ok(lstatSync(join(root, ".git")).isDirectory(), "Stop: expected a local .git directory.");
  assertPlainTree(root, ".git");
  assert.equal(realpathSync.native(git(root, ["rev-parse", "--show-toplevel"]).trim()), root, "Stop: Git root differs from the lab.");
  assert.equal(git(root, ["branch", "--show-current"]).trim(), "training/module-05", "Stop: expected training/module-05.");
  assert.equal(git(root, ["remote"]).trim(), "", "Stop: lab must have no remote.");
  return { root, parent, marker };
}

/** Return the canonical lab root after identity, path, Git, and source-boundary checks; otherwise throw. */
export function guardAttempt(input = process.cwd()) {
  const { root, parent, marker } = verifyAttemptIdentity(input);
  const receipt = installationReceipt(parent);
  assert.equal(marker.learnerVersion, learnerVersion, "Stop: fixture learner target changed.");
  assert.ok(lstatSync(join(root, ".gitattributes")).isFile(), "Stop: source attributes must be a regular file.");
  assert.equal(read(join(root, ".gitattributes")), receipt?.attributes ?? sourceAttributes, "Stop: source attributes must retain the exact normalization rule.");
  const attributes = git(root, ["check-attr", "text", "eol", "whitespace", "--", sourcePath]);
  assert.equal(attributes, `${sourcePath}: text: set\n${sourcePath}: eol: lf\n${sourcePath}: whitespace: unspecified\n`, "Stop: source attributes must not be overridden or suppress whitespace checking.");
  const actual = JSON.parse(read(join(root, sourcePath)));
  const expected = marker.initialSource;
  const purpose = actual.plan?.architecture?.codeStructure?.modules?.[0]?.purpose;
  assert.ok(typeof purpose === "string" && purpose.trim(), "Stop: source purpose must be a nonempty string.");
  expected.plan.architecture.codeStructure.modules[0].purpose = purpose;
  assert.deepEqual(actual, expected, "Stop: only the source purpose may change; preserve authored globs and projection path.");
  // An installed or partial package tree must not evade identity checks by losing a launcher.
  if (["node_modules", ".lab-tools"].some((name) => existsSync(join(root, name)))) {
    verifyLocalBinary(root);
    verifyLearnerInstallation(root);
  }
  return root;
}

function installationReceipt(parent) {
  const path = safePath(parent, "installation.json");
  if (!existsSync(path)) return undefined;
  const receipt = JSON.parse(read(path));
  assert.match(receipt.tree, /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/, "Stop: invalid installed Git tree");
  assert.equal(typeof receipt.attributes, "string", "Stop: installation receipt lacks source attributes");
  return receipt;
}

/** Only a fresh, bounded seed can acquire the release's generated staging list. */
export function installAttempt(root = process.cwd()) {
  guardAttempt(root);
  const parent = dirname(root);
  const receipt = safePath(parent, "installation.json");
  assert.ok(!existsSync(receipt), "Stop: installation already recorded; reset to start again.");
  assert.equal(git(root, ["ls-files"]).trim(), "", "unexpected staged data before installation");
  const seed = tracked.filter((path) => path !== "package-lock.json").sort();
  assert.deepEqual(git(root, ["ls-files", "--others", "--exclude-standard"]).trim().split("\n").sort(), seed,
    "unexpected or missing untracked seed before installation");
  const { marker } = verifyAttemptIdentity(root);
  // An ignored or linked path could otherwise direct a release deposit outside the fresh seed.
  function inspectSeed(folder) {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      const path = folder ? folder + "/" + entry.name : entry.name;
      if (path === ".git" || path === ".lab-home") continue;
      const stat = lstatSync(safePath(root, path));
      if (stat.isDirectory()) inspectSeed(path);
      else {
        assert.ok(stat.isFile() && stat.nlink === 1 && seed.includes(path), "Stop: unexpected install input " + path);
        assert.equal(createHash("sha256").update(readFileSync(join(root, path))).digest("hex"), marker.seedHashes[path], "Stop: changed install input " + path);
      }
    }
  }
  inspectSeed("");
  const evidence = installLearnerRuntime(root);
  // Bind the released installer's index now, before accepting learner checkpoint input.
  const tree = git(root, ["write-tree"]).trim();
  writeFileSync(receipt, JSON.stringify({ tree, attributes: read(join(root, ".gitattributes")), ...evidence }, null, 2) + "\n", { flag: "wx" });
  guardAttempt(root);
  return "Installed launcher and project runtime " + learnerVersion + "; evidence: " + receipt;
}

export function verifyPin(root = process.cwd()) {
  guardAttempt(root);
  assert.equal(JSON.parse(read(safePath(root, "package.json"))).private, true, "fixture must remain private");
  verifyLearnerInstallation(root);
  return learnerVersion;
}

/** Run only the two projection verbs or version with this attempt's pinned tool and private profile. */
export function projectionCommand(root, verb) {
  const commands = { version: ["--version"], "codebase:map": ["codebase:map", "--project-root", "."],
    "verify:codebase-map-fresh": ["verify:codebase-map-fresh", "--project-root", "."] };
  assert.ok(Object.hasOwn(commands, verb), "unknown projection command");
  verifyPin(root);
  const result = spawnSync(process.execPath, [launcherEntry(root), ...commands[verb]], {
    cwd: root, env: learnerCommandEnvironment(root), encoding: "utf8", timeout: 60_000,
  });
  if (result.error) throw result.error;
  assert.notEqual(result.status, null, "projection command was interrupted");
  return result;
}

/** Inspect ignores and stage only the declared fixture, then create a local tag; throw on any mismatch. */
export function checkpoint(root = process.cwd()) {
  guardAttempt(root);
  assert.equal(git(root, ["tag", "--list", "lab-05-start"]).trim(), "", "checkpoint already exists; use a fresh attempt");
  const receipt = installationReceipt(dirname(root));
  assert.ok(receipt, "Stop: checkpoint requires the recorded release installation.");
  verifyPin(root);
  const installed = git(root, ["ls-tree", "-r", "--name-only", receipt.tree]).trim().split("\n").filter(Boolean);
  const checkpointPaths = [...new Set([...tracked, ...installed])].sort();
  assert.equal(git(root, ["diff", "--cached", "--name-only", receipt.tree]).trim(), "", "unexpected staged changes after installation");
  const staged = git(root, ["diff", "--cached", "--name-only"]).trim().split("\n").filter(Boolean);
  assert.ok(staged.every((path) => checkpointPaths.includes(path)), "unexpected staged data: stop and create a fresh attempt");
  const untracked = git(root, ["ls-files", "--others", "--exclude-standard"]).trim().split("\n").filter(Boolean);
  assert.ok(untracked.every((path) => tracked.includes(path)), "unexpected untracked data: preserve it and create a fresh attempt");
  for (const path of tracked) assert.ok(lstatSync(safePath(root, path)).isFile(), "missing checkpoint fixture: " + path);
  process.stderr.write(git(root, ["status", "--short"]));
  for (const path of ignorePaths) process.stderr.write(git(root, ["check-ignore", "-v", "--", path]));
  git(root, ["add", "--", ...tracked]);
  assert.equal(git(root, ["diff", "--name-only"]).trim(), "", "unexpected unstaged edits to installed wiring");
  const accepted = git(root, ["diff", "--cached", "--name-only"]).trim().split("\n").sort();
  assert.deepEqual(accepted, checkpointPaths, "staged paths must exactly match the fixture allowlist");
  process.stderr.write(accepted.join("\n") + "\n");
  const hookEnvironment = learnerCommandEnvironment(root);
  assert.equal(git(root, ["config", "--local", "--get", "core.hooksPath"]).trim(), ".githooks", "Stop: unexpected installed hooks path.");
  assertPlainTree(root, ".githooks");
  git(root, ["-c", "user.name=3Ci Lab Learner", "-c", "user.email=learner@example.invalid", "-c", "commit.gpgsign=false", "commit", "-m", "chore: checkpoint fictional projection lab"], [0], hookEnvironment);
  git(root, ["-c", "tag.gpgSign=false", "tag", "lab-05-start"]);
}

/** Append one clearly labeled simulated fault to a generated MAP; preserve source and reject repeats. */
export function injectDrift(root = process.cwd()) {
  guardAttempt(root);
  const path = safePath(root, mapPath);
  const map = read(path);
  assert.ok(map.includes("AUTO-GENERATED by task codebase:map"), "render a generated MAP first");
  assert.ok(!map.includes("SIMULATED DIRECT EDIT"), "drift already injected");
  writeFileSync(path, map + "\nSIMULATED DIRECT EDIT: this unsupported note has no source change.\n");
}

/** Check the exact source change, existing MAP content, and file boundary; freshness is a separate CLI gate. */
export function verifyResult(root = process.cwd()) {
  guardAttempt(root);
  const source = JSON.parse(read(safePath(root, sourcePath)));
  assert.equal(source.plan.architecture.codeStructure.modules[0].purpose, finalPurpose, "source purpose must describe the requested change");
  const expected = JSON.parse(git(root, ["show", "lab-05-start:" + sourcePath]));
  expected.plan.architecture.codeStructure.modules[0].purpose = finalPurpose;
  assert.deepEqual(source, expected, "only the source purpose may change");
  const changed = git(root, ["diff", "--name-only", "lab-05-start"]).trim().split("\n");
  assert.deepEqual(changed, [sourcePath], "only the source file may differ from the checkpoint; fixture changed");
  assert.equal(git(root, ["ls-files", "--others", "--exclude-standard"]).trim(), "", "unexpected untracked data outside ignored lab runtime");
  const map = read(safePath(root, mapPath));
  assert.ok(map.includes("AUTO-GENERATED by task codebase:map") && map.includes("DO NOT EDIT MANUALLY"), "MAP must exist with its generated banner");
  assert.ok(map.includes("Source of truth: xbrief/PROJECT-DEFINITION.xbrief.json") && map.includes("plan.architecture.codeStructure"), "MAP must name its source");
  const moduleRow = map.split("\n").find((line) => line.includes("stop-code") && line.startsWith("| "));
  assert.ok(moduleRow?.includes(finalPurpose) && moduleRow.includes("src/*.js") && moduleRow.endsWith("| 1 |"), "MAP must show the new purpose, bounded glob, and one matched source file");
  assert.ok(!map.includes("SIMULATED DIRECT EDIT") && !map.includes("directory-derived fallback"), "MAP must be regenerated from authored metadata");
  return true;
}

/**
 * Move one explicitly named guarded attempt and its evidence to the temp archive.
 * @param {string} root Absolute canonical lab root returned by createAttempt.
 * @returns {string} Archive destination containing the intact attempt and evidence.
 * @throws {Error} On unsafe identity, cwd inside the attempt parent, or an existing destination.
 */
export function archiveAttempt(root) {
  assert.equal(arguments.length, 1, archiveUsage);
  assert.ok(typeof root === "string" && isAbsolute(root) && resolve(root) === root, archiveUsage);
  ({ root } = verifyAttemptIdentity(root));
  const parent = dirname(root);
  const cwdFromParent = relative(parent, realpathSync.native(process.cwd()));
  assert.ok(isAbsolute(cwdFromParent) || cwdFromParent === ".." || cwdFromParent.startsWith(".." + sep), "Stop: caller and helper must leave the attempt parent before archive; run the original course helper from outside " + parent + ".");
  const temporaryRoot = dirname(parent);
  const archive = safePath(temporaryRoot, archiveDirectoryName);
  if (!existsSync(archive)) mkdirSync(archive);
  const destination = safePath(archive, basename(parent));
  assert.ok(!existsSync(destination), "Stop: archive destination already exists.");
  // The exact parent includes repository, private evidence, and the lab marker.
  renameSync(parent, destination);
  assert.ok(!existsSync(parent) && existsSync(join(destination, "repo")), "archive move did not complete");
  return destination;
}

function canonicalReclaimDirectory(input) {
  assert.ok(typeof input === "string" && isAbsolute(input) && resolve(input) === input && existsSync(input), reclaimTargetRefusal);
  const stat = lstatSync(input);
  assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), "Stop: reclaim archive path is a symlink or is not a directory: " + input + ".");
  assert.equal(realpathSync.native(input), input, reclaimTargetRefusal);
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
  assert.ok(existsSync(markerPath) && lstatSync(markerPath).isFile() && !lstatSync(markerPath).isSymbolicLink(), "Stop: Module 5 archive marker mismatch.");
  const marker = JSON.parse(read(markerPath));
  assert.ok(marker.lab === "module-05" && marker.root === join(temporaryRoot, basename(destination), "repo"), "Stop: Module 5 archive marker mismatch.");
  const gitDirectory = join(root, ".git");
  assert.ok(existsSync(gitDirectory) && lstatSync(gitDirectory).isDirectory() && !lstatSync(gitDirectory).isSymbolicLink(), "Stop: archived Module 5 attempt lacks a plain .git directory.");
  assertPlainTree(root, ".git");
  assert.equal(realpathSync.native(git(root, ["rev-parse", "--show-toplevel"]).trim()), root, "Stop: archived Git root differs from the Module 5 attempt.");
  assert.equal(git(root, ["branch", "--show-current"]).trim(), "training/module-05", "Stop: archived Module 5 attempt is on the wrong branch.");
  assert.equal(git(root, ["remote"]).trim(), "", "Stop: archived Module 5 attempt has a Git remote.");
  return destination;
}

/** List exact existing Module 5 archive destinations without creating the shared archive directory. */
export function previewReclaim(temporaryRoot = realpathSync.native(tmpdir())) {
  temporaryRoot = canonicalReclaimDirectory(temporaryRoot);
  const archiveRoot = join(temporaryRoot, archiveDirectoryName);
  if (!existsSync(archiveRoot)) return [];
  canonicalReclaimDirectory(archiveRoot);
  return readdirSync(archiveRoot, { withFileTypes: true })
    .filter((entry) => entry.name.startsWith("3ci-directive-lab05-"))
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

/** Delete only exact previewed Module 5 archives after explicit confirmation. */
export function reclaimArchives(targets, { confirmed = false, temporaryRoot = realpathSync.native(tmpdir()) } = {}) {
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
    assert.equal(existsSync(target), false, "Stop: reclaim did not remove the confirmed Module 5 archive: " + target + ".");
  }
  return [...targets];
}

/** Create a fresh attempt after validating either a live root or its same-volume archive destination. */
export function resetAttempt(root = process.cwd()) {
  const temporaryRoot = realpathSync.native(tmpdir());
  if (
    typeof root === "string" && isAbsolute(root) && resolve(root) === root &&
    dirname(root) === join(temporaryRoot, archiveDirectoryName) && archivedParentPattern.test(basename(root))
  ) verifyArchivedAttempt(root, temporaryRoot);
  else verifyAttemptIdentity(root);
  return createAttempt();
}

/** Dispatch one documented lab verb and return its message; throw on bad arguments or failed guards. */
export function main(args = process.argv.slice(2)) {
  if (args[0] === "reclaim" && args.length === 1) return previewReclaim().join("\n");
  if (args[0] === "reclaim" && args[1] === "--confirm" && args.length >= 3) {
    return reclaimArchives(args.slice(2), { confirmed: true }).map((path) => "reclaimed=" + path).join("\n");
  }
  if (args[0] === "archive") {
    assert.equal(args.length, 2, archiveUsage);
    return archiveAttempt(args[1]);
  }
  if (args[0] === "reset") {
    assert.equal(args.length, 2, "Reset uses: reset <absolute-canonical-live-or-archived-root>.");
    return resetAttempt(args[1]);
  }
  assert.equal(args.length, 1, "Use one verb: create, guard, install, version, verify-pin, checkpoint, codebase:map, verify:codebase-map-fresh, inject-drift, verify-result. Archive uses: archive <absolute-canonical-lab-root>. Reclaim uses: reclaim [--confirm <absolute-archive>...].");
  const [verb] = args;
  if (verb === "create") return createAttempt();
  if (verb === "guard") return guardAttempt();
  if (verb === "install") return installAttempt();
  if (verb === "verify-pin") return "OK: launcher/runtime " + verifyPin();
  if (["version", "codebase:map", "verify:codebase-map-fresh"].includes(verb)) {
    const result = projectionCommand(process.cwd(), verb);
    process.stderr.write(result.stderr);
    process.exitCode = result.status;
    return result.stdout.trimEnd();
  }
  if (verb === "checkpoint") { checkpoint(); return "OK: lab-05-start checkpoint"; }
  if (verb === "inject-drift") { injectDrift(); return "OK: simulated MAP drift injected; source unchanged"; }
  if (verb === "verify-result") { verifyResult(); return "OK: source edit, existing MAP, and bounded diff"; }
  throw new Error("Unknown lab verb: " + verb);
}

if (process.argv[1] && realpathSync.native(resolve(process.argv[1])) === realpathSync.native(fileURLToPath(import.meta.url))) {
  try {
    console.log(main());
  } catch (error) {
    console.error("Lab 5 stopped: " + error.message);
    process.exitCode = 1;
  }
}
