import { fakeGraph } from "./fixtures/projection-runtime.mjs";
import { launcherEntry, learnerCommandEnvironment, learnerVersion } from "../labs/fixtures/learner-runtime.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";
import { archiveAttempt as archiveAttemptRaw, checkpoint, createAttempt as createAttemptRaw, guardAttempt, injectDrift, installAttempt, main, previewReclaim, reclaimArchives, resetAttempt as resetAttemptRaw, verifyPin, verifyResult } from "../labs/fixtures/05-projection-drift-recovery/projection-lab.mjs";
import { git, safePath } from "../labs/fixtures/05-projection-drift-recovery/safety.mjs";

const read = (path) => readFileSync(path, "utf8");
const originalHelper = fileURLToPath(new URL("../labs/fixtures/05-projection-drift-recovery/projection-lab.mjs", import.meta.url));
const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const hostTemporaryRoot = realpathSync.native(tmpdir());
const suiteTemporaryRoot = realpathSync.native(mkdtempSync(join(hostTemporaryRoot, "3ci-lab05-suite-")));
const originalTemporaryEnvironment = new Map(["TEMP", "TMP", "TMPDIR"].map((key) => [key, process.env[key]]));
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
  archivedForCleanup.add(archived);
  return archived;
}
after(() => {
  try {
    const remaining = [...archivedForCleanup].filter((path) => existsSync(path));
    if (remaining.length > 0) reclaimArchives(remaining, { confirmed: true });
    for (const parent of parentsForCleanup) rmSync(parent, { force: true, recursive: true });
  } finally {
    for (const [key, value] of originalTemporaryEnvironment) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(suiteTemporaryRoot, { force: true, recursive: true });
  }
});
function runCli(cwd, args, helper = originalHelper) {
  return spawnSync(process.execPath, [helper, ...args], { cwd, encoding: "utf8", timeout: 30_000 });
}
function prepared() {
  const root = createAttempt();
  fakeGraph(root);
  checkpoint(root);
  return root;
}

test("guard refuses an installed graph with missing launchers and a partial install", () => {
  const root = createAttempt();
  fakeGraph(root);
  assert.equal(guardAttempt(root), root);
  const suffixes = process.platform === "win32" ? ["", ".cmd"] : [""];
  for (const suffix of suffixes) {
    const launcher = join(root, ".lab-tools/node_modules/.bin/directive" + suffix);
    renameSync(launcher, launcher + ".retained");
    assert.throws(() => guardAttempt(root), /ENOENT|expected a package file/);
  }
  for (const suffix of suffixes) {
    const launcher = join(root, ".lab-tools/node_modules/.bin/directive" + suffix);
    renameSync(launcher + ".retained", launcher);
  }
  archiveAttempt(root);

  const partial = createAttempt();
  mkdirSync(join(partial, "node_modules"));
  assert.throws(() => guardAttempt(partial), /ENOENT|expected a package file/);
  writeFileSync(join(partial, "node_modules/partial-install.txt"), "preserve\n");
  const archivedPartial = archiveAttempt(partial);
  assert.equal(read(join(archivedPartial, "repo/node_modules/partial-install.txt")), "preserve\n");
});
test("create guards a no-remote feature-branch repo; archive preserves sources", () => {
  const root = createAttempt();
  assert.equal(guardAttempt(root), root);
  assert.equal(git(root, ["remote"]).trim(), "");
  assert.equal(git(root, ["branch", "--show-current"]).trim(), "training/module-05");
  const source = read(join(root, "xbrief/PROJECT-DEFINITION.xbrief.json"));
  const marker = read(join(root, "../lab-state.json"));
  writeFileSync(join(root, "../evidence.md"), "retained archive proof\n");
  const previous = process.cwd();
  const archived = archiveAttempt(root);
  assert.equal(process.cwd(), previous);
  assert.equal(read(join(archived, "repo/xbrief/PROJECT-DEFINITION.xbrief.json")), source);
  assert.equal(read(join(archived, "lab-state.json")), marker);
  assert.equal(read(join(archived, "evidence.md")), "retained archive proof\n");
  assert.throws(() => guardAttempt(root), /ENOENT|no longer exists/);
});
test("fresh reset leaves earlier attempt and evidence intact", () => {
  const first = createAttempt();
  writeFileSync(join(first, "../evidence.md"), "failure evidence\n");
  const second = createAttempt();
  assert.notEqual(first, second);
  assert.equal(read(join(first, "../evidence.md")), "failure evidence\n");
  archiveAttempt(first);
  archiveAttempt(second);
});
test("reclaim preview is read-only and confirmed apply removes only an archived Module 5 attempt", (t) => {
  const emptyTemporaryRoot = realpathSync.native(mkdtempSync(join(tmpdir(), "3ci-lab05-reclaim-empty-")));
  t.after(() => rmSync(emptyTemporaryRoot, { force: true, recursive: true }));
  assert.deepEqual(previewReclaim(emptyTemporaryRoot), []);
  assert.equal(existsSync(join(emptyTemporaryRoot, "3ci-directive-lab-archive")), false);

  const live = createAttempt();
  mkdirSync(join(live, ".npm-cache"));
  writeFileSync(join(live, ".npm-cache", "live.txt"), "keep\n");
  const retired = createAttempt();
  mkdirSync(join(retired, ".npm-cache"));
  writeFileSync(join(retired, ".npm-cache", "retired.txt"), "remove\n");
  const archived = archiveAttempt(retired);

  assert.ok(previewReclaim().includes(archived));
  assert.ok(main(["reclaim"]).split(/\r?\n/).includes(archived));
  assert.throws(() => reclaimArchives([archived]), /explicit confirmation/);
  assert.throws(() => reclaimArchives([live], { confirmed: true }), /archive destination/);
  assert.throws(() => reclaimArchives([repositoryRoot], { confirmed: true }), /archive destination/);
  assert.equal(main(["reclaim", "--confirm", archived]), "reclaimed=" + archived);
  assert.equal(existsSync(archived), false);
  assert.equal(read(join(live, ".npm-cache", "live.txt")), "keep\n");

  const liveArchive = archiveAttempt(live);
  const replacement = resetAttempt(liveArchive);
  assert.equal(guardAttempt(replacement), replacement);
  assert.equal(read(join(liveArchive, "repo/.npm-cache/live.txt")), "keep\n");
  reclaimArchives([liveArchive], { confirmed: true });
  assert.equal(existsSync(join(liveArchive, "repo/.npm-cache")), false);
  reclaimArchives([archiveAttempt(replacement)], { confirmed: true });
});
test("reclaim refuses an archived remote or mismatched identity without deleting evidence", () => {
  const root = createAttempt();
  const archived = archiveAttempt(root);
  const healthy = archiveAttempt(createAttempt());
  const configPath = join(archived, "repo/.git/config");
  const originalConfig = read(configPath);
  try {
    writeFileSync(configPath, originalConfig + '\n[remote "unexpected"]\n\turl = https://example.invalid/fictional.git\n');
    assert.ok(previewReclaim().includes(healthy), "an invalid sibling must not hide a healthy reclaim target");
    assert.equal(previewReclaim().includes(archived), false);
    assert.throws(() => reclaimArchives([archived], { confirmed: true }), /archive destination/);
    assert.equal(existsSync(join(archived, "evidence.md")), true);
  } finally {
    writeFileSync(configPath, originalConfig);
  }

  const markerPath = join(archived, "lab-state.json");
  const originalMarker = read(markerPath);
  try {
    writeFileSync(markerPath, originalMarker.replace('"module-05"', '"other-lab"'));
    assert.ok(previewReclaim().includes(healthy), "a mismatched marker must not hide a healthy reclaim target");
    assert.equal(previewReclaim().includes(archived), false);
    assert.throws(() => reclaimArchives([archived], { confirmed: true }), /archive destination/);
    assert.equal(existsSync(join(archived, "evidence.md")), true);
  } finally {
    writeFileSync(markerPath, originalMarker);
  }
  reclaimArchives([archived], { confirmed: true });
  reclaimArchives([healthy], { confirmed: true });
});
test("guard rejects curriculum and arbitrary roots before writes", () => {
  assert.throws(() => guardAttempt(new URL("../", import.meta.url).pathname), /temporary lab/);
});
test("safePath rejects traversal, absolute paths, and 50 malformed inputs", () => {
  const root = createAttempt();
  for (let i = 0; i < 50; i += 1) assert.throws(() => safePath(root, "../outside-" + i), /relative path/);
  for (const path of ["", ".", "..", "/tmp/outside", "x/../../outside", "x\\outside", "C:/outside"]) {
    assert.throws(() => safePath(root, path), /relative path/);
  }
  archiveAttempt(root);
});
test("guard rejects unexpected remote without changing config", () => {
  const root = createAttempt();
  const path = join(root, ".git/config");
  const original = read(path);
  writeFileSync(path, original + '\n[remote "unexpected"]\n\turl = https://example.invalid/fictional.git\n');
  assert.throws(() => guardAttempt(root), /no remote/);
  assert.throws(() => archiveAttempt(root), /no remote/);
  assert.match(read(path), /unexpected/);
  writeFileSync(path, original);
  archiveAttempt(root);
});
test("guard rejects marker changes", () => {
  const root = createAttempt();
  const path = join(root, "../lab-state.json");
  const original = read(path);
  writeFileSync(path, original.replace('"module-05"', '"other-lab"'));
  assert.throws(() => guardAttempt(root), /marker/);
  writeFileSync(path, original);
  archiveAttempt(root);
});
test("verifyPin rejects missing and changed package graphs", () => {
  const root = createAttempt();
  assert.throws(() => verifyPin(root), /ENOENT|expected a package file/);
  fakeGraph(root);
  assert.equal(verifyPin(root), learnerVersion);
  const path = join(root, "node_modules/@deftai/directive-runtime/package.json");
  const original = read(path);
  writeFileSync(path, original.replace(learnerVersion, "0.119.3"));
  assert.throws(() => verifyPin(root), /wrong version/);
  writeFileSync(path, original);
  archiveAttempt(root);
});
test("checkpoint refuses unexpected staged data and stages only the allowlist", () => {
  const root = createAttempt();
  fakeGraph(root);
  writeFileSync(join(root, "unexpected.txt"), "fictional extra\n");
  git(root, ["add", "--", "unexpected.txt"]);
  assert.throws(() => checkpoint(root), /unexpected staged/);
  git(root, ["rm", "--cached", "--", "unexpected.txt"]);
  assert.throws(() => checkpoint(root), /unexpected untracked/);
  renameSync(join(root, "unexpected.txt"), join(root, "../unexpected.txt"));
  git(root, ["config", "tag.gpgSign", "true"]);
  checkpoint(root);
  assert.equal(git(root, ["cat-file", "-t", "lab-05-start"]).trim(), "commit");
  assert.doesNotMatch(git(root, ["ls-files"]), /unexpected|node_modules|evidence|MAP.md/);
  assert.throws(() => checkpoint(root), /checkpoint already/);
  archiveAttempt(root);
});
test("injected projection drift preserves source and refuses a second injection", () => {
  const root = prepared();
  const source = read(join(root, "xbrief/PROJECT-DEFINITION.xbrief.json"));
  writeFileSync(join(root, ".planning/codebase/MAP.md"), "<!-- AUTO-GENERATED by task codebase:map -->\n");
  injectDrift(root);
  assert.equal(read(join(root, "xbrief/PROJECT-DEFINITION.xbrief.json")), source);
  assert.match(read(join(root, ".planning/codebase/MAP.md")), /SIMULATED DIRECT EDIT/);
  assert.throws(() => injectDrift(root), /already injected/);
  archiveAttempt(root);
});
test("result requires purpose change, meaningful existing MAP, and only permitted source diff", () => {
  const root = prepared();
  assert.throws(() => verifyResult(root), /purpose/);
  const path = join(root, "xbrief/PROJECT-DEFINITION.xbrief.json");
  const source = JSON.parse(read(path));
  source.plan.architecture.codeStructure.modules[0].purpose = "Normalize and validate fictional stop codes.";
  writeFileSync(path, JSON.stringify(source, null, 2) + "\n");
  assert.throws(() => verifyResult(root), /ENOENT|expected a package file/);
  const mapPath = join(root, ".planning/codebase/MAP.md");
  writeFileSync(mapPath, "unmarked output\n");
  assert.throws(() => verifyResult(root), /banner/);
  writeFileSync(mapPath, "<!-- AUTO-GENERATED by task codebase:map -- DO NOT EDIT MANUALLY -->\n<!-- Source of truth: xbrief/PROJECT-DEFINITION.xbrief.json plan.architecture.codeStructure -->\n| stop-code | Stop code | Normalize and validate fictional stop codes. | src/*.js | 1 |\n");
  assert.equal(verifyResult(root), true);
  writeFileSync(join(root, "extra.md"), "unexpected local data\n");
  assert.throws(() => verifyResult(root), /unexpected untracked/);
  renameSync(join(root, "extra.md"), join(root, "../extra.md"));
  writeFileSync(join(root, "src/stop-code.js"), "// unexpected edit\n");
  assert.throws(() => verifyResult(root), /only the source|fixture changed/);
  archiveAttempt(root);
});
test("command interface validates operands and routes guarded fixture actions", () => {
  assert.throws(() => main([]), /one verb/);
  assert.throws(() => main(["unknown"]), /Unknown lab verb/);
  const root = main(["create"]);
  parentsForCleanup.add(dirname(root));
  const previous = process.cwd();
  try {
    process.chdir(root);
    assert.equal(main(["guard"]), root);
    fakeGraph(root);
    assert.equal(main(["verify-pin"]), "OK: launcher/runtime " + learnerVersion);
    assert.match(main(["checkpoint"]), /lab-05-start checkpoint/);
    writeFileSync(join(root, ".planning/codebase/MAP.md"), "<!-- AUTO-GENERATED by task codebase:map -->\n");
    assert.match(main(["inject-drift"]), /source unchanged/);
    assert.throws(() => main(["verify-result"]), /purpose/);
    assert.throws(() => main(["archive"]), /archive.*explicit.*absolute/i);
    assert.throws(() => main(["archive", root]), /caller and helper.*leave.*attempt parent/);
  } finally {
    process.chdir(previous);
  }
  const archived = main(["archive", root]);
  assert.match(archived, /3ci-directive-lab-archive/);
  archivedForCleanup.add(archived);
});

test("archive rejects caller cwd anywhere in the attempt parent before moving evidence", () => {
  const root = createAttempt();
  const parent = dirname(root);
  const nested = join(parent, "private nested folder");
  mkdirSync(nested);
  const source = read(join(root, "xbrief/PROJECT-DEFINITION.xbrief.json"));
  const evidence = read(join(parent, "evidence.md"));
  const destination = join(dirname(parent), "3ci-directive-lab-archive", basename(parent));
  const previous = process.cwd();
  try {
    for (const cwd of [root, parent, join(root, "src"), nested]) {
      process.chdir(cwd);
      assert.throws(() => archiveAttempt(root), /caller and helper.*leave.*attempt parent/);
      assert.equal(process.cwd(), cwd);
      assert.equal(existsSync(destination), false);
      assert.equal(read(join(root, "xbrief/PROJECT-DEFINITION.xbrief.json")), source);
      assert.equal(read(join(parent, "evidence.md")), evidence);
    }
  } finally {
    process.chdir(previous);
  }
  archiveAttempt(root);
});

test("actual CLI requires an explicit canonical target and refuses cwd inside the attempt", () => {
  const root = createAttempt();
  const parent = dirname(root);
  const source = read(join(root, "xbrief/PROJECT-DEFINITION.xbrief.json"));
  for (const cwd of [root, parent, join(root, "src")]) {
    const result = runCli(cwd, ["archive", root]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /caller and helper.*leave.*attempt parent/);
    assert.equal(read(join(root, "xbrief/PROJECT-DEFINITION.xbrief.json")), source);
  }
  const oldInvocation = runCli(root, ["archive"], join(root, "projection-lab.mjs"));
  assert.equal(oldInvocation.status, 1);
  assert.match(oldInvocation.stderr, /archive.*explicit.*absolute/i);
  assert.equal(existsSync(root), true);
  const success = runCli(process.cwd(), ["archive", root]);
  assert.equal(success.status, 0, success.stderr);
  const archived = success.stdout.trim();
  archivedForCleanup.add(archived);
  assert.equal(existsSync(root), false);
  assert.equal(read(join(archived, "repo/xbrief/PROJECT-DEFINITION.xbrief.json")), source);
  assert.equal(existsSync(join(archived, "evidence.md")), true);
});

test("actual archive CLI handles an external helper path containing spaces", () => {
  const root = createAttempt();
  const holder = mkdtempSync(join(realpathSync.native(tmpdir()), "3ci-archive-helper-"));
  const folder = join(holder, "labs", "fixtures", "helper with spaces");
  mkdirSync(folder, { recursive: true });
  copyFileSync(join(repositoryRoot, "labs/fixtures/learner-runtime.mjs"), join(dirname(folder), "learner-runtime.mjs"));
  copyFileSync(join(repositoryRoot, "package.json"), join(holder, "package.json"));
  for (const file of ["projection-lab.mjs", "safety.mjs"]) copyFileSync(join(dirname(originalHelper), file), join(folder, file));
  const result = runCli(folder, ["archive", root], join(folder, "projection-lab.mjs"));
  assert.equal(result.status, 0, result.stderr);
  const archived = result.stdout.trim();
  archivedForCleanup.add(archived);
  assert.equal(existsSync(join(archived, "repo/package.json")), true);
  assert.equal(existsSync(join(folder, "projection-lab.mjs")), true);
});

test("archive rejects missing, extra, relative, noncanonical and foreign targets", () => {
  const root = createAttempt();
  const parent = dirname(root);
  assert.throws(() => archiveAttempt(), /explicit.*absolute.*canonical/);
  assert.throws(() => archiveAttempt(root, root), /explicit.*absolute.*canonical/);
  for (const value of [undefined, "", "repo", relative(dirname(parent), root), root + "/.", root + "/../repo"]) {
    assert.throws(() => archiveAttempt(value), /explicit.*absolute.*canonical/);
    assert.equal(existsSync(root), true);
  }
  for (let i = 0; i < 50; i++) {
    assert.throws(() => archiveAttempt("../foreign-archive-" + i), /explicit.*absolute.*canonical/);
  }
  assert.equal(existsSync(root), true);
  for (const args of [["archive"], ["archive", root, "extra"], ["archive", "repo"], ["archive", parent], ["archive", process.cwd()]]) {
    const result = runCli(process.cwd(), args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /explicit.*absolute|temporary lab/);
    assert.equal(existsSync(root), true);
  }
  for (const verb of ["create", "guard", "verify-pin", "checkpoint", "inject-drift", "verify-result"]) {
    assert.throws(() => main([verb, root]), /one verb/);
  }
  archiveAttempt(root);
});

test("archive refuses an existing destination and preserves both source and destination", (t) => {
  const root = createAttempt();
  const parent = dirname(root);
  const archive = join(dirname(parent), "3ci-directive-lab-archive");
  mkdirSync(archive, { recursive: true });
  const destination = join(archive, basename(parent));
  mkdirSync(destination);
  t.after(() => rmSync(destination, { force: true, recursive: true }));
  writeFileSync(join(destination, "keep.txt"), "existing destination\n");
  const evidence = read(join(parent, "evidence.md"));
  assert.throws(() => archiveAttempt(root), /destination already exists/);
  assert.equal(read(join(parent, "evidence.md")), evidence);
  assert.equal(existsSync(join(root, "package.json")), true);
  assert.equal(read(join(destination, "keep.txt")), "existing destination\n");
});
test("guard rejects changed projection destinations and source globs", () => {
  const root = createAttempt();
  const path = join(root, "xbrief/PROJECT-DEFINITION.xbrief.json");
  const original = read(path);
  const source = JSON.parse(original);
  source.plan.architecture.codeStructure.modules[0].pathGlobs = ["**/*"];
  writeFileSync(path, JSON.stringify(source));
  assert.throws(() => guardAttempt(root), /preserve authored globs/);
  writeFileSync(path, original);
  archiveAttempt(root);
});
test("inherited Git redirection is rejected before creating or inspecting a lab", () => {
  const original = process.env.GIT_WORK_TREE;
  process.env.GIT_WORK_TREE = "/fictional/never-touch";
  try {
    assert.throws(() => createAttempt(), /inherited Git override.*GIT_WORK_TREE/);
    assert.throws(() => guardAttempt(), /inherited Git override.*GIT_WORK_TREE/);
  } finally {
    if (original === undefined) delete process.env.GIT_WORK_TREE;
    else process.env.GIT_WORK_TREE = original;
  }
});

test("release walkthrough installs both packages, repairs projection drift, and preserves terminal source records", () => {
  const root = createAttempt();
  const helper = join(root, "projection-lab.mjs");
  function invoke(verb, expected = 0) {
    const result = spawnSync(process.execPath, [helper, verb], { cwd: root, encoding: "utf8", timeout: 660_000 });
    assert.ifError(result.error);
    assert.equal(result.status, expected, verb + "\n" + result.stdout + result.stderr);
    return result.stdout + result.stderr;
  }
  invoke("guard");
  assert.match(invoke("install"), /Installed launcher and project runtime/);
  assert.equal(invoke("verify-pin").trim(), "OK: launcher/runtime " + learnerVersion);
  const version = invoke("version");
  assert.ok(version.includes("launcher " + learnerVersion) && version.includes("project pins " + learnerVersion));
  const receipt = JSON.parse(read(join(dirname(root), "installation.json")));
  assert.equal(receipt.launcher.exitCode, 0);
  assert.equal(receipt.install.exitCode, 0);
  const sourcePath = "xbrief/PROJECT-DEFINITION.xbrief.json";
  const source = join(root, sourcePath);
  const original = read(source);
  const folders = { proposed: "draft", pending: "pending", active: "running", completed: "completed", cancelled: "cancelled" };
  // Exercise project:render in the same disposable installation, then restore the untouched Lab 5 seed.
  const records = [];
  for (const [folder, status] of Object.entries(folders)) {
    const id = "fictional-" + folder;
    const path = folder + "/" + id + ".xbrief.json";
    const body = JSON.stringify({ xBRIEFInfo: { version: "0.8" }, plan: { title: id, status, items: [] } });
    writeFileSync(join(root, "xbrief", path), body, { flag: "wx" });
    records.push({ folder, status, id, path, body });
  }
  const project = JSON.parse(original);
  project.plan.items = [{ id: "fictional-completed", title: "Historical terminal entry", status: "completed" }];
  writeFileSync(source, JSON.stringify(project));
  const render = spawnSync(process.execPath, [launcherEntry(root), "project:render"], {
    cwd: root, env: learnerCommandEnvironment(root), encoding: "utf8", timeout: 60_000,
  });
  assert.ifError(render.error);
  assert.equal(render.status, 0, render.stdout + render.stderr);
  const refreshed = JSON.parse(read(source));
  assert.deepEqual(refreshed.plan.narratives, project.plan.narratives);
  assert.deepEqual(refreshed.plan.architecture, project.plan.architecture);
  const expectedRows = records.slice(0, 3).map(({ id, status, path, folder }) => [id, status, path, folder]);
  assert.deepEqual(refreshed.plan.items.map(({ id, status, metadata }) => [id, status, metadata.source_path, metadata.lifecycle_folder]), expectedRows);
  for (const { path, body } of records) {
    const file = join(root, "xbrief", path);
    assert.equal(read(file), body, "render must preserve each open and terminal source");
    rmSync(file);
  }
  writeFileSync(source, original);
  invoke("checkpoint");
  for (const file of [".deft/GENERATION.json", ".deft/directive/data-schema.json", "package-lock.json"]) {
    assert.equal(git(root, ["ls-files", "--error-unmatch", file]).trim(), file);
  }
  assert.equal(git(root, ["status", "--short"]), "");
  const map = join(root, ".planning/codebase/MAP.md");
  invoke("codebase:map");
  assert.match(invoke("verify:codebase-map-fresh"), /MAP is fresh/);
  const retained = join(dirname(root), "initial-MAP.md");
  renameSync(map, retained);
  assert.match(invoke("verify:codebase-map-fresh"), /MAP is fresh/, "the absent-MAP check is advisory");
  invoke("codebase:map");
  assert.equal(read(map), read(retained));
  invoke("inject-drift");
  assert.match(invoke("verify:codebase-map-fresh", 1), /MAP is stale/);
  assert.equal(read(source), original);
  invoke("codebase:map");
  assert.match(invoke("verify:codebase-map-fresh"), /MAP is fresh/);
  assert.equal(read(map), read(retained));
  const changed = original.replace("Normalize fictional stop codes.", "Normalize and validate fictional stop codes.");
  assert.notEqual(changed, original);
  writeFileSync(source, changed);
  assert.match(invoke("verify:codebase-map-fresh", 1), /MAP is stale/);
  invoke("codebase:map");
  invoke("verify:codebase-map-fresh");
  assert.match(invoke("verify-result"), /bounded diff/);
  assert.equal(git(root, ["diff", "--check"]), "");
  assert.equal(git(root, ["diff", "--name-only"]).trim(), sourcePath);
  const reset = resetAttempt(root);
  assert.equal(existsSync(join(reset, ".planning/codebase/MAP.md")), false);
  const completed = archiveAttempt(root);
  assert.equal(read(join(completed, "repo", sourcePath)), changed);
  assert.ok(existsSync(join(completed, "installation.json")));
  archiveAttempt(reset);
});

test("fresh install refuses edited configuration and unexpected seed files before npm", () => {
  const root = createAttempt();
  const config = join(root, ".npmrc");
  const initial = read(config);
  writeFileSync(config, initial + "offline=true\n");
  assert.throws(() => installAttempt(root), /changed install input/);
  assert.equal(existsSync(join(root, ".lab-tools")), false);
  writeFileSync(config, initial);
  const target = join(root, ".planning", "unexpected.txt");
  writeFileSync(target, "retained unexpected file\n");
  assert.throws(() => installAttempt(root), /unexpected install input/);
  assert.equal(read(target), "retained unexpected file\n");
  assert.throws(() => checkpoint(root), /recorded release installation/);
  archiveAttempt(root);
});

test("a hard-linked MAP cannot overwrite retained evidence", () => {
  const root = createAttempt();
  const evidence = join(dirname(root), "evidence.md");
  const initial = read(evidence);
  const linked = join(root, ".planning/codebase/MAP.md");
  linkSync(evidence, linked);
  assert.throws(() => injectDrift(root), /hard-linked/);
  assert.equal(read(evidence), initial);
  rmSync(linked);
  archiveAttempt(root);
});
