import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { accessSync, constants, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { devNull } from "node:os";
import { delimiter, dirname, join, parse, resolve } from "node:path";

const course = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
export const learnerVersion = course.directiveTraining.migrationTarget;
assert.match(learnerVersion, /^\d+\.\d+\.\d+$/, "the learner runtime target must be exact");

// Windows may print its temporary root with a DOS 8.3 name. Accept that spelling
// only if every path component is a real directory/file at the requested location.
function isPlainCanonicalPath(path) {
  if (realpathSync.native(path) === path) return true;
  if (process.platform !== "win32" || realpathSync(path) !== path) return false;
  for (let part = path; dirname(part) !== part; part = dirname(part)) {
    if (lstatSync(part).isSymbolicLink()) return false;
  }
  return true;
}

export function launcherBinDirectory(root) {
  return join(root, ".lab-tools", "node_modules", ".bin");
}

/** Seed the profile only inside a newly allocated, canonical attempt. Never adopt an existing home. */
export function initializeLearnerProfile(root) {
  assert.ok(isPlainCanonicalPath(root), "Stop: the learner root is linked.");
  const profile = join(root, ".lab-home");
  mkdirSync(profile, { mode: 0o700 });
  mkdirSync(join(profile, "tmp"), { mode: 0o700 });
  if (process.platform === "win32") {
    mkdirSync(join(profile, "AppData", "Roaming"), { recursive: true });
    mkdirSync(join(profile, "AppData", "Local"));
  }
}

/** A process may write anywhere under its home or temporary directory, including nested host-adapter paths. */
function verifyPrivateProfile(path) {
  const stat = lstatSync(path);
  assert.ok(!stat.isSymbolicLink(), "Stop: the learner profile contains a link: " + path);
  if (stat.isDirectory()) {
    for (const name of readdirSync(path)) verifyPrivateProfile(join(path, name));
  } else {
    assert.ok(stat.isFile() && stat.nlink === 1, "Stop: the learner profile contains a linked or special file: " + path);
  }
}

/** Host tools remain discoverable on PATH. Their writable user directories belong to the attempt. */
export function learnerEnvironment(root, { allowMissingProfile = false } = {}) {
  assert.ok(isPlainCanonicalPath(root), "Stop: the learner root is linked.");
  const profile = join(root, ".lab-home");
  const profileStat = lstatSync(profile, { throwIfNoEntry: false });
  if (profileStat) {
    verifyPrivateProfile(profile);
    assert.ok(profileStat.isDirectory(), "Stop: the learner profile must be a directory.");
  } else {
    assert.ok(allowMissingProfile, "Stop: this attempt lacks a private learner profile; reset to create a fresh attempt.");
  }
  const temp = join(profile, "tmp");
  const env = {
    PATH: process.env.PATH,
    HOME: profile,
    USERPROFILE: profile,
    TMPDIR: temp,
    TEMP: temp,
    TMP: temp,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: join(profile, ".gitconfig"),
  };
  assert.ok(env.PATH, "Stop: the caller supplied no PATH; run the helper from a normal shell.");
  if (process.platform === "win32") {
    for (const key of ["SystemRoot", "SystemDrive", "windir", "COMSPEC", "PATHEXT",
      "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432", "ProgramData"]) {
      if (process.env[key]) env[key] = process.env[key];
    }
    // Windows PowerShell 5.1 derives module locations at startup. Give the Restricted
    // doctor probe its system modules without importing the caller's user module path.
    assert.ok(env.SystemRoot, "Stop: Windows SystemRoot is missing. Run the helper from a normal Windows shell.");
    env.PSModulePath = join(env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "Modules");
    env.PSModuleAnalysisCachePath = join(profile, "AppData", "Local", "ModuleAnalysisCache");
    env.APPDATA = join(profile, "AppData", "Roaming");
    env.LOCALAPPDATA = join(profile, "AppData", "Local");
    const driveRoot = parse(profile).root;
    env.HOMEDRIVE = driveRoot.slice(0, -1);
    env.HOMEPATH = profile.slice(env.HOMEDRIVE.length);
  }
  return env;
}

/** These values also isolate the npm child that Directive starts to install the runtime. */
export function learnerNpmEnvironment(root) {
  return {
    NPM_CONFIG_USERCONFIG: join(root, ".npmrc"),
    NPM_CONFIG_GLOBALCONFIG: devNull,
    NPM_CONFIG_CACHE: join(root, ".npm-cache"),
    NPM_CONFIG_REGISTRY: "https://registry.npmjs.org/",
    NPM_CONFIG_IGNORE_SCRIPTS: "true",
    NPM_CONFIG_AUDIT: "false",
    NPM_CONFIG_FUND: "false",
  };
}

export function launcherInstallArgs(root) {
  return ["install", "--prefix", join(root, ".lab-tools"), "--no-save", "--package-lock=false",
    "--ignore-scripts", "--no-audit", "--no-fund", "@deftai/directive@" + learnerVersion];
}

function pinnedEntry(packageDirectory, name) {
  const entry = join(packageDirectory, "dist", "bin.js");
  const manifest = join(packageDirectory, "package.json");
  for (const path of [entry, manifest]) {
    assert.ok(lstatSync(path, { throwIfNoEntry: false })?.isFile(), "Runtime refusal: expected a package file at " + path + ".");
    assert.ok(isPlainCanonicalPath(path), "Stop: package file resolves outside its expected location: " + path);
  }
  const pkg = JSON.parse(readFileSync(manifest, "utf8"));
  assert.equal(pkg.name, name, "Stop: unexpected Directive package identity");
  assert.equal(pkg.version, learnerVersion, "Stop: wrong version of " + name);
  return entry;
}

/** Use Node with this entry point for shell-independent invocation; also prove the learner's actual shim exists. */
export function launcherEntry(root) {
  const entry = pinnedEntry(join(root, ".lab-tools", "node_modules", "@deftai", "directive"), "@deftai/directive");
  const windows = process.platform === "win32";
  for (const name of ["deft", "directive"]) {
    const shim = join(launcherBinDirectory(root), name + (windows ? ".cmd" : ""));
    try {
      accessSync(shim, windows ? constants.F_OK : constants.X_OK);
    } catch {
      assert.fail("Runtime refusal: the attempt launcher is missing or not executable at " + shim + ".");
    }
    if (windows) {
      assert.ok(lstatSync(shim).isFile() && isPlainCanonicalPath(shim), "Stop: Windows launcher is not an attempt-owned file.");
      assert.ok(readFileSync(shim, "utf8").includes("..\\@deftai\\directive\\dist\\bin.js"), "Stop: Windows launcher does not name the installed package.");
    } else {
      assert.equal(realpathSync.native(shim), entry, "Stop: an attempt launcher points to a different package.");
    }
  }
  return entry;
}

/** Run the pinned launcher's Windows shim setup without enabling other npm lifecycle scripts. */
export function prepareLearnerLauncher(root) {
  const entry = launcherEntry(root);
  if (process.platform !== "win32") return;
  const hook = join(root, ".lab-tools", "node_modules", "@deftai", "directive", "bin", "deft-hook");
  assert.ok(isPlainCanonicalPath(hook), "Stop: launcher setup must use the installed package.");
  assert.ok(lstatSync(hook).isFile(), "Stop: expected the installed hook entry.");
  const bin = launcherBinDirectory(root);
  assert.ok(isPlainCanonicalPath(bin), "Stop: launcher setup needs a private bin directory.");
  execFileSync(process.execPath, [hook, "--remove-windows-ps1-shims"], {
    cwd: root, env: learnerEnvironment(root), timeout: 30_000, stdio: "pipe",
  });
  for (const name of ["directive", "deft", "deft-hook"]) {
    assert.equal(lstatSync(join(bin, name + ".ps1"), { throwIfNoEntry: false }), undefined,
      "Stop: launcher setup left a PowerShell script in the private bin directory.");
    assert.ok(lstatSync(join(bin, name + ".cmd")).isFile(), "Stop: launcher setup requires the package's .cmd shim.");
  }
  assert.equal(launcherEntry(root), entry);
}

export function runtimeEntry(root) {
  return pinnedEntry(join(root, "node_modules", "@deftai", "directive-runtime"), "@deftai/directive-runtime");
}

/** Use the same attempt-owned launcher for Directive, task children and the checkpoint hook. */
export function learnerCommandEnvironment(root) {
  const env = learnerEnvironment(root);
  return { ...env, ...learnerNpmEnvironment(root), PATH: launcherBinDirectory(root) + delimiter + env.PATH };
}

export function learnerNpmCli() {
  const directories = [dirname(process.execPath), ...(process.env.PATH ?? "").split(delimiter).filter(Boolean)];
  for (const directory of directories) {
    for (const suffix of ["node_modules/npm/bin/npm-cli.js", "../lib/node_modules/npm/bin/npm-cli.js"]) {
      const path = resolve(directory, suffix);
      if (lstatSync(path, { throwIfNoEntry: false })?.isFile()) return realpathSync.native(path);
    }
  }
  assert.fail("Runtime refusal: install npm with Node before starting the exercise.");
}

/** Install both public packages inside a fresh, guarded no-remote exercise. */
export function installLearnerRuntime(root) {
  const env = learnerCommandEnvironment(root);
  for (const name of [".lab-tools", "node_modules", ".npm-cache", "package-lock.json"]) {
    assert.equal(lstatSync(join(root, name), { throwIfNoEntry: false }), undefined,
      "Stop: install needs a fresh attempt without " + name + "; reset after a partial install.");
  }
  for (const name of ["package.json", ".npmrc"]) {
    const path = join(root, name);
    const stat = lstatSync(path);
    assert.ok(stat.isFile() && stat.nlink === 1 && isPlainCanonicalPath(path), "Stop: linked install input " + name);
  }
  function execute(args) {
    const result = spawnSync(process.execPath, args, { cwd: root, env, encoding: "utf8", timeout: 300_000 });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, (result.stderr || "") + (result.stdout || ""));
    return { command: [process.execPath, ...args].join(" "), exitCode: result.status, stdout: result.stdout, stderr: result.stderr };
  }
  const launcher = execute([learnerNpmCli(), ...launcherInstallArgs(root)]);
  prepareLearnerLauncher(root);
  // The release compares --root with the expanded working-tree path reported by Git.
  const install = execute([launcherEntry(root), "install", "--target-version", learnerVersion, "--yes", "--root", realpathSync.native(root)]);
  verifyLearnerInstallation(root);
  return { launcher, install };
}

export function verifyLearnerInstallation(root) {
  launcherEntry(root);
  runtimeEntry(root);
  const read = (name) => JSON.parse(readFileSync(join(root, name), "utf8"));
  assert.equal(read("package.json").devDependencies?.["@deftai/directive-runtime"], learnerVersion, "unexpected project runtime pin");
  assert.equal(read("package-lock.json").packages?.["node_modules/@deftai/directive-runtime"]?.version, learnerVersion, "unexpected locked runtime");
}
