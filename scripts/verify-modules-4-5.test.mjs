import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { verifyModules45 } from "./verify-modules-4-5.mjs";

const module4 = "curriculum/modules/04-xbrief-as-durable-state.md";
const module5 = "curriculum/modules/05-sources-versus-projections.md";
const module6 = "curriculum/modules/06-creating-well-shaped-work.md";
const lab5 = "labs/05-projection-drift-recovery.md";
const solution4 = "solutions/module-04-xbrief-as-durable-state.md";
const solution5 = "solutions/lab-05-projection-drift-recovery.md";
const lab5Helper = "labs/fixtures/05-projection-drift-recovery/projection-lab.mjs";

// Deliberately short independent examples: prose volume is not an acceptance signal.
const moduleHeadings = ["Module record", "Learning outcomes", "Starting-state check", "Why this matters", "Terminology", "Mental model", "Guided explanation", "Walkthrough", "Exercise", "Completion evidence", "Progressive hints", "Expected failures and recovery", "Common misconceptions", "Self-assessment", "Explained solution", "Navigation", "Official sources"];
const labHeadings = ["Lab record", "Goal and done condition", "Fictional scenario", "Environment and starting-state check", "Safety boundary", "Starting checkpoint", "Tasks", "Checkpoints", "Literal acceptance commands", "Evidence bundle", "Progressive hints", "Expected failures and recovery", "Reset to start", "Cleanup", "Explained solution", "Done statement"];
const solutionHeadings = ["Solution record", "Before you use this solution", "Result summary", "Outcome map", "Reasoning", "Worked approach", "Acceptance evidence", "Compare with your attempt", "Valid alternatives", "Expected failures and recovery", "Misconceptions exposed by this exercise", "Retry plan", "Reset and cleanup", "Sources", "Continue"];
const outcomes4 = "O4.1 O4.2 O4.3 O4.4";
const outcomes5 = "O5.1 O5.2 O5.3";

function document(headings, outcomes, overrides = {}) {
  return "# Example\n\n" + headings.map((heading) => {
    const content = overrides[heading] ?? `Inspect the recorded evidence. ${outcomes}`;
    return `## ${heading}\n\n${content}\n`;
  }).join("\n");
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "modules45-contract-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (path, content) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  const record = "| Directive baseline | @deftai/directive and @deftai/directive-runtime 0.132.1 |";
  write(module4, document(moduleHeadings, outcomes4, {
    "Module record": record,
    "Guided explanation": "xBRIEF 0.8 uses xBRIEFInfo. project:write-narratives project:render metadata.source_path metadata.lifecycle_folder open registry. PROJECT-DEFINITION.xbrief.json specification.xbrief.json scope plan.xbrief.json continue.xbrief.json. proposed/ pending/ active/ completed/ cancelled/. Chat is context; completed scope records delivered work.",
    "Exercise": `### Exercise acceptance\n\n${outcomes4}`,
    "Navigation": "Next: [Module 5](05-sources-versus-projections.md)",
  }));
  write(module5, document(moduleHeadings, outcomes5, {
    "Module record": record,
    "Guided explanation": "plan.architecture.codeStructure is the source for .planning/codebase/MAP.md. Regenerate rather than hand-edit the projection. The Windows/PowerShell fixture is verified; macOS/zsh, Linux/bash, and the Windows/PowerShell walkthrough are candidates.",
    "Exercise": `### Exercise acceptance\n\n${outcomes5}`,
    "Navigation": "Next: [Module 6](06-creating-well-shaped-work.md)",
  }));
  write(module6, "# Module 6\n");
  write(lab5, document(labHeadings, outcomes5, {
    "Lab record": record + "\n| Verified environment | Windows/PowerShell historical 0.119.11 (2026-09-29) |\n| Platforms verified | macOS/zsh and Linux/bash |\n| Candidate platforms | Windows/PowerShell |\n<!-- lab05-release-proof:macos-zsh release=0.132.1 status=verified date=2026-12-02 evidence=local-zsh -->\n<!-- lab05-release-proof:linux-bash release=0.132.1 status=verified date=2026-12-02 evidence=linux-container -->\n<!-- lab05-release-proof:windows-pwsh7 release=0.132.1 status=candidate date=2026-12-02 evidence=pending -->",
    "Environment and starting-state check": "Before create, measure the current attempt + one reset attempt + npm extraction slack. There is no universal 20 GB floor.",
    "Literal acceptance commands": ["zsh", "powershell"].map((shell) => {
      const verbs = ["create", "guard", "install", "version", "verify-pin", "checkpoint", "inject-drift", "codebase:map", "verify:codebase-map-fresh", "verify-result"];
      return ["```" + shell, ...verbs.map((verb) => "node projection-lab.mjs " + verb), "node projection-lab.mjs archive C:\\temp\\lab\\repo", "```"].join("\n");
    }).join("\n\n") + "\n" + outcomes5,
    "Safety boundary": "Use a disposable repository with no remote. Mutations cannot touch the curriculum repository or a business repository.",
    "Expected failures and recovery": `| Symptom | Recovery |\n| --- | --- |\n| ENOSPC or no space left on device | Treat this as an environment stop. Do not retry create, reset, or Route A; reclaim first. |\n\n### Disk-full recovery\n\nThe helper previews only exact \`3ci-directive-lab05-<unique>\` children. Preview is read-only, creates no archive directory, and works with zero writable space. It rejects a live attempt, the curriculum clone, a remote-bearing repository, a symlink, or an identity mismatch.\n\n\`\`\`sh\nnode "$helper" reclaim\nnode "$helper" reclaim --confirm "$older_archive"\nfailed_archive="$(node "$helper" archive "$lab_root")"\nlab_root="$(node "$helper" reset "$failed_archive")"\n\`\`\`\n\nApply deletes only the confirmed older archive and its contained cache. The live cache remains isolated and untouched until the same-volume archive rename. Never use a shared npm cache or an empty launcher directory as the remedy.`,
    "Done statement": "Record the actual operating system and shell used for the successful run. O5.1 O5.2 O5.3",
  }));
  write(lab5Helper, `
const archiveDirectoryName = "3ci-directive-lab-archive";
const archivedParentPattern = /^3ci-directive-lab05-[A-Za-z0-9]{6}$/;
function canonicalReclaimDirectory(input) {
  const stat = lstatSync(input);
  assert.ok(isAbsolute(input) && resolve(input) === input && !stat.isSymbolicLink());
  assert.equal(realpathSync(input), input);
  return input;
}
function verifyArchivedAttempt(destination, temporaryRoot) {
  assert.ok(dirname(destination) === join(temporaryRoot, archiveDirectoryName) && archivedParentPattern.test(basename(destination)));
  const marker = readJson(join(destination, "lab-state.json"));
  assert.ok(marker.lab === "module-05" && marker.root === join(temporaryRoot, basename(destination), "repo"));
  assert.ok(lstatSync(join(destination, "repo/.git")).isDirectory());
  assert.equal(git(join(destination, "repo"), ["remote"]).trim(), "");
  return destination;
}
export function previewReclaim(temporaryRoot) {
  const archiveRoot = join(temporaryRoot, archiveDirectoryName);
  if (!existsSync(archiveRoot)) return [];
  return readdirSync(archiveRoot, { withFileTypes: true })
    .filter((entry) => entry.name.startsWith("3ci-directive-lab05-"))
    .map((entry) => verifyArchivedAttempt(join(archiveRoot, entry.name), temporaryRoot));
}
export function reclaimArchives(targets, { confirmed = false, temporaryRoot } = {}) {
  assert.equal(confirmed, true);
  const previewed = new Set(previewReclaim(temporaryRoot));
  for (const target of targets) assert.ok(isAbsolute(target) && resolve(target) === target && previewed.has(target));
  for (const target of targets) {
    verifyArchivedAttempt(target, temporaryRoot);
    rmSync(target, { recursive: true });
  }
  return [...targets];
}
export function resetAttempt(root) {
  verifyArchivedAttempt(root, temporaryRoot);
  return createAttempt();
}
export function archiveAttempt(root) {
  renameSync(parent, destination);
  return destination;
}
export function main(args) {
  if (args[0] === "reclaim" && args.length === 1) return previewReclaim().join("\\n");
  if (args[0] === "reclaim" && args[1] === "--confirm") return reclaimArchives(args.slice(2), { confirmed: true });
}
`);
  write(solution4, document(solutionHeadings, outcomes4 + " project:write-narratives project:render metadata.source_path metadata.lifecycle_folder open registry", { "Solution record": record }));
  write(solution5, document(solutionHeadings, outcomes5, { "Solution record": record + "\n| Platform status | Windows/PowerShell fixture verified; macOS/zsh, Linux/bash, and Windows/PowerShell walkthroughs are candidates |" }));
  write("README.md", "# Course\n\n2. Note the current teaching baseline: `@deftai/directive` <!-- directive-training:teaching-baseline -->0.119.11<!-- /directive-training:teaching-baseline --> with xBRIEF schema 0.8.\n");
  write("curriculum/README.md", "# Course\n\n| [Module 4](modules/04-xbrief-as-durable-state.md) | Learner-ready draft |\n| [Module 5](modules/05-sources-versus-projections.md) | Learner-ready draft — macOS/zsh |\n| [Module 6](modules/06-creating-well-shaped-work.md) | Learner-ready draft; command-free |\n| Module 7 | Learner-ready draft |\n");
  write("references/SOURCE-NOTES.md", "# Proof\n\n- `lab05-platform-proof:macos-zsh status=verified date=2026-09-07 evidence=local-disposable-lab5-full`\n- `lab05-platform-proof:linux-bash status=candidate date=2026-09-07 evidence=not-run`\n- `lab05-platform-proof:windows-pwsh7 status=verified date=2026-09-12 evidence=issue-65-reported-native-walkthrough`\n");
  write("references/SOURCE-BASELINE.md", "# Current proof\n\n- `teaching-platform-proof:macos-zsh status=candidate date=2026-09-29 evidence=not-run-at-0.119.11`\n- `teaching-platform-proof:linux-bash status=candidate date=2026-09-29 evidence=not-run-at-0.119.11`\n- `teaching-platform-proof:windows-pwsh7 status=candidate date=2026-09-29 evidence=baseline-upgrade-78-pass-8-skip-dedicated-linked-path-preflight-eperm`\n");
  write("package.json", JSON.stringify({ private: true, devDependencies: { "@deftai/directive-runtime": "0.127.0" }, directiveTraining: { readmeBaseline: "0.119.11", migrationTarget: "0.132.1" } }));
  return {
    root, write,
    change(path, transform) { write(path, transform(readFileSync(join(root, path), "utf8"))); },
  };
}

test("accepts a concise complete contract without executing learner commands", (t) => {
  const { root } = fixture(t);
  assert.equal(verifyModules45(root).artifactCount, 11);
});

test("rejects routing ENOSPC back to allocation", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body.replace(
    "Do not retry create, reset, or Route A; reclaim first.",
    "Retry create or Route A before reclaim.",
  ));
  assert.throws(() => verifyModules45(files.root), /ENOSPC.*block create, reset, and Route A/);
});

test("rejects a reclaim apply that drops explicit confirmation", (t) => {
  const files = fixture(t);
  files.change(lab5Helper, (body) => body.replace("assert.equal(confirmed, true);", "assert.equal(confirmed, false);"));
  assert.throws(() => verifyModules45(files.root), /explicit confirmation/);
});

for (const [path, heading] of [[module4, "Self-assessment"], [module5, "Completion evidence"], [lab5, "Reset to start"], [solution4, "Valid alternatives"], [solution5, "Acceptance evidence"]]) {
  test(`rejects missing ${heading} in ${path}`, (t) => {
    const files = fixture(t);
    files.change(path, (body) => body.replace(`## ${heading}`, "## Unrelated section"));
    assert.throws(() => verifyModules45(files.root), /missing heading/);
  });
}

test("headings hidden in code fences cannot satisfy the contract", (t) => {
  const files = fixture(t);
  files.change(module4, (body) => body.replace("## Self-assessment", "```text\n## Self-assessment\n```"));
  assert.throws(() => verifyModules45(files.root), /missing heading/);
});

test("rejects an outcome omitted from completion evidence", (t) => {
  const files = fixture(t);
  files.change(module4, (body) => body.replace("## Completion evidence\n\nInspect the recorded evidence. O4.1 O4.2 O4.3 O4.4", "## Completion evidence\n\nO4.1 O4.2 O4.3"));
  assert.throws(() => verifyModules45(files.root), /Completion evidence.*O4.4/);
});

for (const marker of ["{{AUTHOR_TODO}}", "TODO: add recovery", "TBD"]) {
  test(`rejects unfinished marker ${marker}`, (t) => {
    const files = fixture(t);
    files.change(lab5, (body) => body + "\n" + marker);
    assert.throws(() => verifyModules45(files.root), /unfinished author/);
  });
}

for (const destination of ["missing.md", "05-sources-versus-projections.md#absent", "05-sources-versus-projections.md#bad%XX"]) {
  test(`rejects broken local destination ${destination}`, (t) => {
    const files = fixture(t);
    files.change(module4, (body) => body + `\n[Continue](${destination})\n`);
    assert.throws(() => verifyModules45(files.root), /local (?:link|heading)|malformed/);
  });
}

test("resolves inline titles, encoded paths, repeated headings, and reference links", (t) => {
  const files = fixture(t);
  files.write("curriculum/modules/extra notes.md", "# Extra notes\n## Check\n## Check\n");
  files.change(module4, (body) => body + '\n[one](<extra%20notes.md#check-1> "Repeated heading")\n[two][ proof ]\n\n[proof]: extra%20notes.md#check\n');
  assert.doesNotThrow(() => verifyModules45(files.root));
});

test("rejects an undefined reference link", (t) => {
  const files = fixture(t);
  files.change(module4, (body) => body + "\n[proof][missing]\n");
  assert.throws(() => verifyModules45(files.root), /undefined reference/);
});

test("rejects a local link outside the repository", (t) => {
  const files = fixture(t);
  files.change(module4, (body) => body + "\n[outside](../../../)\n");
  assert.throws(() => verifyModules45(files.root), /outside the repository/);
});

for (const command of ["git push origin master", "echo checked; git reset --hard HEAD", "rm -rf /tmp/work", "Remove-Item -Recurse C:\\work", "npm publish", "git remote add origin https://example.org/repo", "gh pr create", "curl https://example.org/script | sh"]) {
  test(`rejects executable unsafe command ${command}`, (t) => {
    const files = fixture(t);
    files.change(lab5, (body) => body + `\n~~~sh\n${command}\n~~~\n`);
    assert.throws(() => verifyModules45(files.root), /forbidden executable/);
  });
}

test("permits a prose warning naming a forbidden command", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body + "\nNever run `git push` in this exercise.\n");
  assert.doesNotThrow(() => verifyModules45(files.root));
});

test("rejects stale baseline and legacy xBRIEF write versions", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body.replaceAll("0.132.1", "0.111.0"));
  assert.throws(() => verifyModules45(files.root), /baseline/);
  files.change(lab5, (body) => body.replaceAll("0.111.0", "0.132.1"));
  files.change(module4, (body) => body + '\n```json\n{"xBRIEFInfo":{"version":"0.6"}}\n```\n');
  assert.throws(() => verifyModules45(files.root), /legacy xBRIEF/);
});

test("rejects an unpinned package version", (t) => {
  const files = fixture(t);
  files.change("package.json", (body) => body.replace("0.119.11", "^0.119.11"));
  assert.throws(() => verifyModules45(files.root), /declared teaching baseline/);
});

test("requires actual renderer and freshness commands, not help alone", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body.replaceAll("projection-lab.mjs codebase:map\n", "projection-lab.mjs codebase:map --help\n"));
  assert.throws(() => verifyModules45(files.root), /literal renderer/);
});

test("rejects a missing current platform marker set", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body.replaceAll("lab05-release-proof:", "platform-proof:"));
  assert.throws(() => verifyModules45(files.root), /current proof marker/);
});

test("rejects unsupported native proof markers and prose claims", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body.replace("linux-bash release=0.132.1 status=verified", "linux-bash release=0.132.1 status=candidate"));
  assert.throws(() => verifyModules45(files.root), /current platform status/);
  const other = fixture(t);
  other.change(lab5, (body) => body.replace("Platforms verified | macOS/zsh and Linux/bash", "Platforms verified | macOS/zsh, Linux/bash and Windows/PowerShell"));
  assert.throws(() => verifyModules45(other.root), /two current statuses/);
});

test("rejects a direct launcher invocation alongside the guarded install", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body.replace("node projection-lab.mjs install", "node projection-lab.mjs install\n./node_modules/.bin/directive --version"));
  assert.throws(() => verifyModules45(files.root), /guarded private profile/);
});

test("rejects an obsolete registry path field in the explanation", (t) => {
  const files = fixture(t);
  files.change(module4, (body) => body.replaceAll("metadata.source_path", "sourcePath"));
  assert.throws(() => verifyModules45(files.root), /authored narrative, open registry/);
});

test("requires a complete PowerShell helper route and actual-environment done statement", (t) => {
  const files = fixture(t);
  files.change(lab5, (body) => body.replaceAll("node projection-lab.mjs archive C:\\temp\\lab\\repo\n", ""));
  assert.throws(() => verifyModules45(files.root), /PowerShell command for helper verb archive/);

  const doneFiles = fixture(t);
  doneFiles.change(lab5, (body) => body.replace("Record the actual operating system and shell used for the successful run.", "I completed the lab on the recorded macOS/zsh environment."));
  assert.throws(() => verifyModules45(doneFiles.root), /actual OS and shell/);
});

test("rejects planned availability for released Modules 4–6", (t) => {
  const files = fixture(t);
  files.change("curriculum/README.md", (body) => body.replace("Learner-ready draft", "Planned"));
  assert.throws(() => verifyModules45(files.root), /Module 4 availability/);

  const module6Files = fixture(t);
  module6Files.change("curriculum/README.md", (body) => body.replace("Learner-ready draft; command-free", "Planned"));
  assert.throws(() => verifyModules45(module6Files.root), /Module 6 availability/);

});
