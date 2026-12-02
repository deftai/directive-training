import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { learnerVersion } from "../../labs/fixtures/learner-runtime.mjs";
import { git } from "../../labs/fixtures/05-projection-drift-recovery/safety.mjs";

const read = (path) => readFileSync(path, "utf8");
const windowsShims = JSON.parse(read(new URL("./windows-directive-shims.json", import.meta.url))).files;

// Inert package files let guard and line-ending tests vary one failure without downloading a release.
export function fakeGraph(root) {
  const version = learnerVersion;
  const bin = join(root, ".lab-tools/node_modules/.bin");
  mkdirSync(bin, { recursive: true });
  for (const [name, prefix] of [["directive", ".lab-tools/"], ["directive-runtime", ""]]) {
    const directory = join(root, prefix + "node_modules/@deftai/" + name);
    mkdirSync(join(directory, "dist"), { recursive: true });
    writeFileSync(join(directory, "package.json"), JSON.stringify({ name: "@deftai/" + name, version }));
    writeFileSync(join(directory, "dist/bin.js"), "#!/usr/bin/env node\n", { mode: 0o755 });
  }
  for (const name of ["directive", "deft"]) {
    if (process.platform === "win32") {
      for (const suffix of ["", ".cmd"]) writeFileSync(join(bin, name + suffix), windowsShims[suffix]);
    } else symlinkSync("../@deftai/directive/dist/bin.js", join(bin, name));
  }
  const manifest = JSON.parse(read(join(root, "package.json")));
  manifest.devDependencies = { "@deftai/directive-runtime": version };
  writeFileSync(join(root, "package.json"), JSON.stringify(manifest));
  writeFileSync(join(root, "package-lock.json"), JSON.stringify({ packages: { "node_modules/@deftai/directive-runtime": { version } } }));
  mkdirSync(join(root, ".githooks"));
  git(root, ["config", "--local", "core.hooksPath", ".githooks"]);
  writeFileSync(join(dirname(root), "installation.json"), JSON.stringify({
    tree: git(root, ["write-tree"]).trim(), attributes: read(join(root, ".gitattributes")),
  }));
}
