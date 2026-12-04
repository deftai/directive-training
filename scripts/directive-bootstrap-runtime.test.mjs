import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { initializeLearnerProfile, learnerEnvironment } from "../labs/fixtures/learner-runtime.mjs";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const workspace = realpathSync.native(mkdtempSync(join(tmpdir(), "directive-bootstrap-runtime-")));
initializeLearnerProfile(workspace);
const userconfig = join(workspace, "user.npmrc");
const globalconfig = join(workspace, "global.npmrc");
const cache = join(workspace, "cache");
const pinnedPrefix = join(workspace, "prefix-pinned");

const caller = join(workspace, "simulated-caller");
mkdirSync(join(caller, ".openclaw", "workspace", "skills"), { recursive: true });
writeFileSync(join(caller, ".openclaw", "workspace", "skills", "keep.txt"), "untouched\n");
const priorProfile = projectDigest(caller);
const priorValues = new Map(["HOME", "USERPROFILE", "LOCALAPPDATA", "APPDATA"].map((key) => [key, process.env[key]]));
for (const key of priorValues.keys()) process.env[key] = caller;
after(() => {
  try {
    assert.equal(projectDigest(caller), priorProfile, "public npm bootstrap or upgrade modified the caller profile");
  } finally {
    for (const [key, value] of priorValues) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(workspace, { recursive: true, force: true });
  }
});

const packageJson = JSON.parse(readFileSync(join(repositoryRoot, "package.json"), "utf8"));
assert.match(
  packageJson.scripts["test:runtime"],
  /scripts\/directive-bootstrap-runtime\.test\.mjs/,
  "the sibling runtime module must be invoked from test:runtime",
);
assert.doesNotMatch(
  packageJson.scripts["test:content"] + packageJson.scripts["test:teaching-baseline"],
  /directive-bootstrap-runtime/,
  "the registry install must stay off test:content and teaching-baseline tests",
);

writeFileSync(userconfig, "registry=https://registry.npmjs.org/\naudit=false\nfund=false\nignore-scripts=true\n");
writeFileSync(globalconfig, "audit=false\nfund=false\n");

function isNpmExecPath(execPath) {
  if (typeof execPath !== "string" || execPath.length === 0) return false;
  const name = basename(execPath).toLowerCase();
  return name === "npm-cli.js" || name === "npm";
}

function npmCliScript() {
  const execPath = process.env.npm_execpath;
  if (isNpmExecPath(execPath) && existsSync(execPath)) {
    return execPath;
  }
  const searchRoots = [dirname(process.execPath), resolve(dirname(process.execPath), "..")];
  if (isNpmExecPath(execPath)) {
    searchRoots.unshift(dirname(execPath), resolve(dirname(execPath), ".."));
  }
  const pathValue = process.env.PATH;
  const suffixes = process.platform === "win32"
    ? ["", ...(process.env.PATHEXT ?? ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean)]
    : [""];
  for (const directory of pathValue.split(delimiter).filter(Boolean)) {
    for (const suffix of suffixes) {
      const candidate = join(directory, "npm" + suffix);
      if (existsSync(candidate)) {
        searchRoots.push(dirname(candidate), resolve(dirname(candidate), ".."));
      }
    }
  }
  for (const searchRoot of searchRoots) {
    for (const relativePath of ["node_modules/npm/bin/npm-cli.js", "lib/node_modules/npm/bin/npm-cli.js"]) {
      const candidate = join(searchRoot, relativePath);
      if (existsSync(candidate)) return candidate;
    }
  }
  assert.fail("npm-cli.js is required for the isolated bootstrap observation");
}

function isolationFlags() {
  return [
    "--userconfig", userconfig,
    "--globalconfig", globalconfig,
    "--cache", cache,
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "--loglevel", "error",
  ];
}

function runNpm(args, timeout = 60_000) {
  const result = spawnSync(process.execPath, [npmCliScript(), ...isolationFlags(), ...args], {
    cwd: workspace,
    encoding: "utf8",
    timeout,
    env: learnerEnvironment(workspace),
  });
  if (result.error) throw result.error;
  assert.equal(result.signal, null, `npm ${args[0]} terminated by signal ${result.signal}`);
  assert.equal(
    result.status,
    0,
    `npm ${args.join(" ")} failed (${result.status}): ${result.stderr}${result.stdout}`,
  );
  return result.stdout;
}

const version = packageJson.directiveTraining.migrationTarget;
let launcherEntry;
before(() => {
  runNpm(["install", "--global", "--prefix", pinnedPrefix, "@deftai/directive@" + version], 300_000);
  const modules = runNpm(["root", "--global", "--prefix", pinnedPrefix]).trim();
  const launcher = join(modules, "@deftai/directive");
  const manifest = JSON.parse(readFileSync(join(launcher, "package.json"), "utf8"));
  assert.equal(manifest.version, version);
  launcherEntry = join(launcher, manifest.bin.directive);
}, { timeout: 300_000 });

function freshConsumer(name) {
  const root = join(workspace, name);
  mkdirSync(root);
  const env = {
    ...learnerEnvironment(workspace),
    NPM_CONFIG_USERCONFIG: userconfig,
    NPM_CONFIG_GLOBALCONFIG: globalconfig,
    NPM_CONFIG_CACHE: cache,
    NPM_CONFIG_REGISTRY: "https://registry.npmjs.org/",
    NPM_CONFIG_IGNORE_SCRIPTS: "true",
  };
  const git = spawnSync("git", ["init", "--quiet", "--initial-branch=training/bootstrap"], { cwd: root, env, encoding: "utf8" });
  assert.equal(git.status, 0, git.stderr);
  const run = (...args) => {
    const result = spawnSync(process.execPath, [launcherEntry, ...args], {
      cwd: root, env, encoding: "utf8", timeout: 300_000,
    });
    if (result.error) throw result.error;
    return result;
  };
  return { root, run };
}

test("the isolated launcher identifies itself before project activation", () => {
  const { run } = freshConsumer("unconfigured");
  const identity = run("--version");
  assert.equal(identity.status, 0, identity.stderr);
  assert.ok(identity.stdout.includes("launcher " + version));
  assert.match(identity.stdout, /no pin/);
  const inventory = run("commands");
  assert.equal(inventory.status, 1);
  assert.match(inventory.stdout + inventory.stderr, /No Directive project here/);
});

/** Capture file bytes, modes, directory entries, and link targets, including ignored dependencies and Git state. */
function projectDigest(root) {
  const hash = createHash("sha256");
  function snapshot(directory) {
    for (const name of readdirSync(directory).sort()) {
      const path = join(directory, name);
      const stat = lstatSync(path);
      hash.update(JSON.stringify([path, stat.mode, stat.isFile() ? stat.size : null]));
      if (stat.isDirectory()) snapshot(path);
      else if (stat.isSymbolicLink()) hash.update(JSON.stringify(readlinkSync(path)));
      else hash.update(readFileSync(path));
    }
  }
  snapshot(root);
  return hash.digest("hex");
}

test("upgrade dry-run plans the exact release change and preserves the installed project", { timeout: 300_000 }, () => {
  const { root, run } = freshConsumer("upgrade");
  const previous = "0.132.1";
  assert.notEqual(version, previous, "the upgrade exercise requires two different releases");
  const installed = run("install", "--target-version", previous, "--yes", "--root", root);
  assert.equal(installed.status, 0, installed.stderr + installed.stdout);
  const identity = run("--version");
  assert.equal(identity.status, 0, identity.stderr);
  assert.ok(identity.stdout.includes("launcher " + version + " · project pins " + previous + " (installed (metadata verified))"));

  const before = projectDigest(root);
  const plan = run("upgrade", "--target-version", version, "--dry-run", "--root", root);
  assert.equal(plan.status, 0, plan.stderr + plan.stdout);
  assert.ok(plan.stdout.includes("Current version:  " + previous), plan.stdout);
  assert.ok(plan.stdout.includes("Target version:   " + version), plan.stdout);
  assert.ok(plan.stdout.includes("[dry-run] no changes made."), plan.stdout);
  assert.equal(projectDigest(root), before, "upgrade preview changed the disposable repository");
});
