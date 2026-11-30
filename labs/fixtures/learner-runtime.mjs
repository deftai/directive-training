import assert from "node:assert/strict";
import { accessSync, constants, lstatSync, readFileSync, realpathSync } from "node:fs";
import { devNull } from "node:os";
import { join } from "node:path";

const course = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
export const learnerVersion = course.directiveTraining.migrationTarget;
assert.match(learnerVersion, /^\d+\.\d+\.\d+$/, "the learner runtime target must be exact");

export function launcherBinDirectory(root) {
  return join(root, ".lab-tools", "node_modules", ".bin");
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
    assert.equal(realpathSync.native(path), path, "Stop: package file resolves outside its expected location: " + path);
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
      assert.ok(lstatSync(shim).isFile() && realpathSync.native(shim) === shim, "Stop: Windows launcher is not an attempt-owned file.");
      assert.ok(readFileSync(shim, "utf8").includes("..\\@deftai\\directive\\dist\\bin.js"), "Stop: Windows launcher does not name the installed package.");
    } else {
      assert.equal(realpathSync.native(shim), entry, "Stop: an attempt launcher points to a different package.");
    }
  }
  return entry;
}

export function runtimeEntry(root) {
  return pinnedEntry(join(root, "node_modules", "@deftai", "directive-runtime"), "@deftai/directive-runtime");
}
