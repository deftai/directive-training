import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { assertTeachingBaselinePin } from "./teaching-baseline.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

const requiredFiles = [
  ".github/workflows/modules-2-3-platform-validation.yml",
  "README.md",
  "assessments/README.md",
  "curriculum/README.md",
  "curriculum/modules/01-what-directive-is.md",
  "curriculum/modules/02-installation-and-anatomy.md",
  "curriculum/modules/03-authority-and-context.md",
  "labs/02-disposable-initialization.md",
  "labs/fixtures/02-disposable-initialization/init-lab.mjs",
  "labs/fixtures/02-disposable-initialization/package.json",
  "labs/fixtures/learner-runtime.mjs",
  "scripts/assert-doctor-warning-set.mjs",
  "labs/README.md",
  "package.json",
  "references/GLOSSARY.md",
  "references/QUICK-REFERENCE.md",
  "references/SOURCE-BASELINE.md",
  "references/SOURCE-NOTES.md",
  "solutions/README.md",
  "solutions/lab-02-disposable-initialization.md",
  "solutions/module-01-what-directive-is.md",
  "solutions/module-03-authority-and-context.md",
];

// Normalize at the read boundary so every content and local-heading check sees the same lines.
const readText = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const read = (relativePath) => readText(resolve(root, relativePath));
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Keep this verifier self-contained: the portability suite copies it without the later-module
// verifiers, so Module 2's reclaim contract cannot depend on verify-modules-4-5.mjs.
function markdownParts(content) {
  const prose = [];
  const blocks = [];
  let fence;
  for (const line of content.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (!fence && marker) {
      fence = { marker: marker[1], language: marker[2].trim().toLowerCase(), lines: [] };
    } else if (fence && marker && marker[1][0] === fence.marker[0] && marker[1].length >= fence.marker.length && !marker[2].trim()) {
      blocks.push({ language: fence.language, content: fence.lines.join("\n") });
      fence = undefined;
    } else if (fence) {
      fence.lines.push(line);
    } else {
      prose.push(line);
    }
  }
  assert.ok(!fence, "unclosed Markdown code fence");
  return { prose: prose.join("\n"), blocks };
}

function headingSection(markdown, heading) {
  const normalized = markdown.replace(/\r\n?/g, "\n");
  const headings = [...normalized.matchAll(/^(#{2,4}) (.+?)[ \t]*#*[ \t]*$/gm)];
  const start = headings.find((match) => match[2] === heading);
  assert.ok(start, `missing heading: ${heading}`);
  const level = start[1].length;
  const end = headings.find((match) => match.index > start.index && match[1].length <= level);
  return normalized.slice(start.index + start[0].length, end?.index ?? normalized.length);
}

function declaredFunction(source, name, label) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${label} must define ${name}`);
  const signature = /\)\s*\{/.exec(source.slice(start));
  assert.ok(signature, `${label} has a malformed ${name} declaration`);
  const open = start + signature.index + signature[0].lastIndexOf("{");
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    else if (source[index] === "}" && --depth === 0) return source.slice(start, index + 1);
  }
  assert.fail(`${label} has an unterminated ${name} declaration`);
}

function assertModule2ReclaimHelperContract(helper) {
  const label = "Lab 2 helper";
  const preview = declaredFunction(helper, "previewReclaim", label);
  const reclaim = declaredFunction(helper, "reclaimArchives", label);
  const archivedIdentity = declaredFunction(helper, "verifyArchivedModule02", label);
  const archive = declaredFunction(helper, "archiveAttempt", label);
  const reset = declaredFunction(helper, "resetAttempt", label);
  const rollback = declaredFunction(helper, "rollbackIncompleteSeed", label);

  assert.match(helper, /3ci-directive-module-02-archive\./, `${label} is missing its exact archive class`);
  assert.match(preview, /3ci-directive-module-02-archive\.|startsWith\(archivePrefix\)/, `${label} preview must filter its exact archive prefix`);
  assert.doesNotMatch(preview, /\b(?:mkdirSync|mkdtempSync)\s*\(/, `${label} reclaim preview must create no directories`);
  assert.match(helper, /\bisAbsolute\([^)]*\)[\s\S]{0,160}\bresolve\([^)]*\)\s*===/, `${label} reclaim must require absolute canonical targets`);
  assert.match(helper, /\bisSymbolicLink\(\)/, `${label} reclaim must reject symlinks`);
  assert.match(helper, /\b(?:realpathSync|canonicalPath)\s*\(/, `${label} reclaim must recheck canonical identity`);
  assert.match(archivedIdentity, /marker\.lab/, `${label} reclaim must verify the archive marker lab identity`);
  assert.match(archivedIdentity, /marker\.root/, `${label} reclaim must verify the archive marker root identity`);
  assert.match(archivedIdentity, /\["remote"\]/, `${label} reclaim must reject archived repositories with remotes`);
  assert.match(archivedIdentity, /\.git/, `${label} reclaim must verify the archived Git identity`);
  assert.match(reclaim, /assert\.equal\(confirmed,\s*true\b/, `${label} reclaim apply requires explicit confirmation`);
  assert.match(reclaim, /new Set\(previewReclaim\(/, `${label} reclaim apply must use a fresh preview`);
  assert.match(reclaim, /previewed\.has\(target\)/, `${label} reclaim apply must accept only exact previewed targets`);
  assert.match(reclaim, /\bisAbsolute\(target\)[\s\S]{0,100}\bresolve\(target\)\s*===\s*target/, `${label} reclaim apply must reject relative or noncanonical targets`);
  const revalidate = reclaim.lastIndexOf("verifyArchivedModule02(target");
  const remove = reclaim.indexOf("rmSync(target");
  assert.ok(revalidate >= 0 && remove > revalidate, `${label} reclaim apply must revalidate immediately before deletion`);
  assert.match(rollback, /dirname\(root\)[\s\S]{0,100}parent/, `${label} rollback must bind deletion to the captured direct parent`);
  assert.match(rollback, /attemptPattern\.test\(basename\(root\)\)/, `${label} rollback must require the helper-created attempt identity`);
  assert.match(rollback, /isDirectory\(\)[\s\S]{0,100}!lstatSync\(root\)\.isSymbolicLink\(\)/, `${label} rollback must require a plain non-linked directory`);
  assert.match(rollback, /canonicalPath\(root\)[\s\S]{0,60}root/, `${label} rollback must recheck the exact canonical root`);
  assert.match(rollback, /rmSync\(root,\s*\{\s*force:\s*true,\s*recursive:\s*true\s*\}\)/, `${label} rollback may remove only the exact unpublished root`);
  assert.equal((helper.match(/\brmSync\s*\(/g) ?? []).length, 2, `${label} may delete only an exact unpublished seed and a validated archive`);
  assert.equal((rollback.match(/\brmSync\s*\(/g) ?? []).length, 1, `${label} rollback must own exactly one bounded tree deletion`);
  assert.equal((reclaim.match(/\brmSync\s*\(/g) ?? []).length, 1, `${label} validated reclaim apply must own exactly one archive deletion`);
  assert.match(archive, /renameSync\(parent,\s*(?:destination|archiveTarget)\)/, `${label} archive must remain a same-volume rename`);
  const resetValidation = reset.indexOf("verifyArchivedModule02(");
  const resetCreate = reset.indexOf("createAttempt(");
  assert.ok(resetValidation >= 0 && resetCreate > resetValidation, `${label} reset must validate the post-archive destination before fresh-attempt reset creation`);
  assert.match(helper, /(?:verb|args\[0\])\s*===\s*"reclaim"[\s\S]{0,160}previewReclaim\(/, `${label} CLI must expose read-only reclaim preview`);
  assert.match(helper, /"--confirm"[\s\S]{0,180}reclaimArchives\([^;]+confirmed:\s*true/, `${label} CLI must expose exact confirmed reclaim apply`);
}

function assertModule2EnospcContract(lab) {
  const label = "Lab 2";
  const expectedFailures = headingSection(markdownParts(lab).prose, "Expected failures and recovery");
  assert.match(expectedFailures, /ENOSPC[\s\S]{0,100}no space left on device/i, `${label} must name ENOSPC and no-space-left`);
  assert.match(expectedFailures, /environment stop/i, `${label} must classify ENOSPC as an environment stop`);
  assert.match(
    expectedFailures,
    /(?:(?:Do not retry|remain blocked)[\s\S]{0,180}\bcreate\b[\s\S]{0,80}\breset\b[\s\S]{0,80}Route A[\s\S]{0,140}\breclaim\b|archive-reclaim[\s\S]{0,120}\bcreate\b[\s\S]{0,80}\breset\b[\s\S]{0,80}Route A[\s\S]{0,100}remain blocked until capacity returns)/i,
    `${label} ENOSPC recovery must block create, reset, and Route A until reclaim`,
  );
  assert.match(lab, /current attempt(?: parent)?[\s\S]{0,100}one (?:fresh |fully installed )?reset attempt(?: parent)?[\s\S]{0,100}npm\s+extraction\s+slack/i, `${label} must teach the per-environment peak-space recipe`);
  assert.match(lab, /no universal\s+20 GB floor/i, `${label} must not turn the reported 20 GB into a universal floor`);

  const recovery = headingSection(lab, "Disk-full recovery");
  assert.ok(recovery.includes("3ci-directive-module-02-archive.<unique>"), `${label} must name its exact archive destination class`);
  assert.match(recovery, /read-only[\s\S]{0,600}creates no archive directory[\s\S]{0,120}zero\s+(?:writable|free)\s+space/i, `${label} reclaim preview must be read-only and zero-space safe`);
  assert.match(recovery, /^\s*node [^\n]*\breclaim\s*$/m, `${label} must show the read-only reclaim preview command`);
  assert.match(recovery, /^\s*[^\n]*node [^\n]*\breclaim --confirm [^\n]+$/m, `${label} must show exact confirmed reclaim apply`);
  const confirmed = recovery.indexOf("reclaim --confirm");
  const afterConfirmed = recovery.slice(confirmed);
  const archive = afterConfirmed.search(/\barchive\b/);
  const reset = afterConfirmed.search(/\breset\b/);
  assert.ok(confirmed >= 0 && archive > 0 && reset > archive, `${label} disk-full recovery must reclaim, then archive, then reset`);
  assert.match(recovery, /same-volume[\s\x60]*archive[\s\x60]*rename|same-volume[\s\S]{0,40}rename/i, `${label} must preserve archive as a same-volume rename`);
  const normalizedRecovery = recovery.toLowerCase().replace(/\s+/g, " ");
  for (const unsafe of ["live attempt", "curriculum clone", "remote-bearing repository", "symlink", "identity mismatch"]) {
    assert.ok(normalizedRecovery.includes(unsafe), `${label} reclaim must reject ${unsafe}`);
  }
  assert.match(recovery, /(?:only the confirmed[\s\S]{0,80}archive[\s\S]{0,100}(?:contained|local\s+npm)\s+cache|confirmed archive[\s\S]{0,80}(?:contained|local\s+npm)\s+cache only)/i, `${label} reclaim must delete only the confirmed archive and its cache`);
  assert.match(recovery, /live[\s\S]{0,80}cache[\s\S]{0,100}isolated[\s\S]{0,100}untouched|live cache remains isolated and untouched|does not touch the live failed attempt or its\s+cache/i, `${label} reclaim must preserve the live isolated cache`);
  assert.match(recovery, /(?:Never use|Do not introduce) a shared npm\s+cache/i, `${label} must not introduce a shared npm cache`);
  assert.match(recovery, /(?:(?:Never use|do not treat)[\s\S]{0,100}empty launcher\s+director(?:y|ies)[\s\S]{0,80}(?:remedy|recovery|workaround)|empty launcher\s+director(?:y|ies)[\s\S]{0,80}(?:not|no)[\s\S]{0,80}(?:remedy|recovery|workaround))/i, `${label} must reject empty-launcher cleanup as the remedy`);
}

function assertDiskCapacityGuideContract(courseMap, labsGuide) {
  assert.match(courseMap, /current attempt[\s\S]{0,100}one fresh reset attempt[\s\S]{0,100}npm\s+extraction\s+slack/i, "course map must teach the per-environment peak-space recipe");
  assert.match(courseMap, /(?:no universal|not substitute a universal)\s+20 GB floor/i, "course map must not teach a universal 20 GB floor");
  assert.match(courseMap, /ENOSPC[\s\S]{0,80}no space left on device[\s\S]{0,100}environment stop[\s\S]{0,120}\bcreate\b[\s\S]{0,80}\breset\b[\s\S]{0,80}Route A[\s\S]{0,100}blocked[\s\S]{0,100}reclaim/i, "course map must block create, reset, and Route A during an ENOSPC environment stop until reclaim");
  assert.match(courseMap, /Each attempt keeps its\s+own npm cache[\s\S]{0,80}shared cache is outside/i, "course map must require attempt-local npm caches");
  for (const archiveClass of [
    "3ci-directive-module-02-archive.<unique>",
    "3ci-directive-lab-archive/",
    "3ci-directive-capstone-archive/",
  ]) {
    assert.ok(labsGuide.includes(archiveClass), `lab environment guide is missing archive class: ${archiveClass}`);
  }
  assert.match(labsGuide, /A helper never crosses these classes/i, "lab environment guide must keep the three archive classes disjoint");
  const capacity = headingSection(labsGuide, "Disk capacity and ENOSPC recovery");
  assert.match(capacity, /representative successful run[\s\S]{0,120}fully installed current attempt[\s\S]{0,120}one fully installed reset attempt/i, "lab environment guide must size from representative installed attempts");
  assert.match(capacity, /Before a first run[\s\S]{0,120}estimate[\s\S]{0,180}representative successful\s+run[\s\S]{0,180}same\s+environment/i, "lab environment guide must distinguish first-run estimation from measured capacity");
  assert.match(capacity, /matching record[\s\S]{0,260}(?:version|package graph)[\s\S]{0,260}(?:measured terms|three terms)/i, "a first-run record must carry enough applicability evidence to be actionable");
  assert.match(capacity, /no matching record[\s\S]{0,260}approved bootstrap[\s\S]{0,260}monitor/i, "the first-run guide must supply a safe bootstrap path when no matching record exists");
  assert.match(capacity, /no matching record[\s\S]{0,500}no approved bootstrap[\s\S]{0,160}environment-blocked/i, "the first-run guide must stop when neither evidence path is available");
  assert.match(capacity, /if \(-not \(Test-Path -LiteralPath \$Path\)\) \{ throw /, "PowerShell capacity measurement must reject a missing tree instead of counting it as zero");
  assert.match(capacity, /current attempt \+ one reset attempt \+ npm extraction slack/i, "lab environment guide is missing the exact peak-space recipe");
  assert.match(capacity, /no universal\s+20 GB minimum/i, "lab environment guide must reject a universal 20 GB minimum");
  assert.match(capacity, /ENOSPC[\s\S]{0,80}no space left on device[\s\S]{0,100}environment stop/i, "lab environment guide must classify ENOSPC as an environment stop");
  assert.match(capacity, /Do not retry[\s\S]{0,100}\bcreate\b[\s\S]{0,80}\breset\b[\s\S]{0,80}Route A[\s\S]{0,180}reclaim/i, "lab environment guide must block allocation until reclaim");
  assert.match(capacity, /^node <helper> reclaim\s*$/m, "lab environment guide must show read-only reclaim preview");
  assert.match(capacity, /^node <helper> reclaim --confirm <exact-older-archive-path-printed-by-preview>\s*$/m, "lab environment guide must show exact confirmed reclaim apply");
  assert.match(capacity, /read-only[\s\S]{0,80}creates no archive directory[\s\S]{0,120}no writable space/i, "lab environment guide must make preview zero-space safe");
  assert.match(capacity, /confirm only exact older archive destinations[\s\S]{0,180}revalidates immediately before deletion/i, "lab environment guide must constrain confirmed deletion to a fresh preview");
  const normalizedCapacity = capacity.toLowerCase().replace(/\s+/g, " ");
  for (const unsafe of ["live attempt", "curriculum clone", "repository with a remote", "symlink", "identity mismatch", "relative path", "another archive class"]) {
    assert.ok(normalizedCapacity.includes(unsafe), `lab environment guide reclaim must reject ${unsafe}`);
  }
  assert.match(capacity, /After capacity returns[\s\S]{0,120}archive the live failed parent[\s\S]{0,120}(?:reset|create)[\s\S]{0,80}fresh attempt/i, "lab environment guide must reclaim, archive, then replace the attempt");
  assert.match(capacity, /live failed parent[\s\S]{0,120}\bcreate\b[\s\S]{0,100}printed[\s\S]{0,80}repository root/i, "lab environment guide must identify an archivable failed parent by the printed create root");
  assert.match(capacity, /\bcreate\b[\s\S]{0,80}does not run package installation[\s\S]{0,140}later\s+`install`[\s\S]{0,180}package tree is partial/i, "lab environment guide must distinguish a partial install from create");
  assert.match(capacity, /create`? itself stops before[\s\S]{0,80}returning a root[\s\S]{0,220}reclaim a valid older archive[\s\S]{0,140}rerun[\s\S]{0,80}\bcreate\b/i, "lab environment guide must route an interrupted create without guessing a partial path");
  assert.match(capacity, /Module 2[\s\S]{0,100}reset sibling transactionally[\s\S]{0,180}exact unpublished[\s\S]{0,120}previous valid marker[\s\S]{0,180}previous root[\s\S]{0,80}archived and reclaimed/i, "Module 2 reset failure must preserve a reclaimable prior attempt");
  assert.match(capacity, /confirmed archive[\s\S]{0,80}contained cache only[\s\S]{0,100}never deletes a\s+live cache/i, "lab environment guide must bound deletion to the confirmed archive and its cache");
  assert.match(capacity, /Every npm cache remains attempt-local/i, "lab environment guide must prohibit shared npm caches");
  assert.match(capacity, /Empty launcher directories[\s\S]{0,100}not the primary remedy/i, "lab environment guide must reject empty-launcher cleanup as the remedy");
  const independent = headingSection(labsGuide, "Independent recovery order");
  const enospc = independent.indexOf("If the error is `ENOSPC`");
  const otherError = independent.indexOf("For any other error");
  const routeA = independent.indexOf("If non-ENOSPC state remains uncertain");
  assert.ok(enospc >= 0 && otherError > enospc && routeA > otherError, "independent recovery must route ENOSPC before ordinary Route A recovery");
  assert.match(independent, /read-only reclaim preview[\s\S]{0,100}exact older archive[\s\S]{0,120}archive the failed live parent[\s\S]{0,80}then reset/i, "independent recovery must reclaim an older archive, archive the live parent, then reset");
}

const courseMarkdownRoots = ["assessments", "curriculum", "labs", "maintainers", "references", "solutions", "templates"];
const courseSourceFiles = ["README.md", "xbrief/PROJECT-DEFINITION.xbrief.json"];
const collectMarkdown = (directory) => {
  for (const entry of readdirSync(resolve(root, directory), { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) collectMarkdown(path);
    else if (entry.isFile() && entry.name.endsWith(".md")) courseSourceFiles.push(path);
  }
};
for (const directory of courseMarkdownRoots) collectMarkdown(directory);

const claimLabel = /\b(?:Directive behavior|3Ci policy|Course guidance)\b/i;
for (const relativePath of courseSourceFiles) {
  assert.doesNotMatch(read(relativePath), claimLabel, `${relativePath} contains a removed claim label`);
}
for (const entry of readdirSync(resolve(root, "curriculum/modules"), { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
  const relativePath = `curriculum/modules/${entry.name}`;
  assert.doesNotMatch(read(relativePath), /\b3(?:\s|-)?ci\b/i, `${relativePath} contains organization-specific 3Ci language`);
}

for (const relativePath of requiredFiles) {
  const absolutePath = resolve(root, relativePath);
  assert.ok(existsSync(absolutePath), `missing required artifact: ${relativePath}`);
  assert.ok(statSync(absolutePath).size > 0, `required artifact is empty: ${relativePath}`);
}

const headingContracts = {
  "curriculum/modules/02-installation-and-anatomy.md": [
    "Module record",
    "Learning outcomes",
    "Starting-state check",
    "Why this matters",
    "Terminology",
    "Mental model",
    "Guided explanation",
    "Walkthrough",
    "Exercise",
    "Completion evidence",
    "Progressive hints",
    "Expected failures and recovery",
    "Common misconceptions",
    "Self-assessment",
    "Explained solution",
    "Navigation",
    "Official sources",
  ],
  "curriculum/modules/03-authority-and-context.md": [
    "Module record",
    "Learning outcomes",
    "Starting-state check",
    "Why this matters",
    "Terminology",
    "Mental model",
    "Guided explanation",
    "Walkthrough",
    "Exercise",
    "Completion evidence",
    "Progressive hints",
    "Expected failures and recovery",
    "Common misconceptions",
    "Self-assessment",
    "Explained solution",
    "Navigation",
    "Official sources",
  ],
  "labs/02-disposable-initialization.md": [
    "Lab record",
    "Goal and done condition",
    "Fictional scenario",
    "Environment and starting-state check",
    "Safety boundary",
    "Starting checkpoint",
    "Tasks",
    "Checkpoints",
    "Literal acceptance commands",
    "Evidence bundle",
    "Progressive hints",
    "Expected failures and recovery",
    "Reset to start",
    "Cleanup",
    "Explained solution",
    "Done statement",
  ],
  "solutions/lab-02-disposable-initialization.md": [
    "Solution record",
    "Before you use this solution",
    "Result summary",
    "Outcome map",
    "Reasoning",
    "Worked approach",
    "Acceptance evidence",
    "Compare with your attempt",
    "Valid alternatives",
    "Expected failures and recovery",
    "Misconceptions exposed by this exercise",
    "Retry plan",
    "Reset and cleanup",
    "Sources",
    "Continue",
  ],
  "solutions/module-03-authority-and-context.md": [
    "Solution record",
    "Before you use this solution",
    "Result summary",
    "Outcome map",
    "Reasoning",
    "Worked approach",
    "Acceptance evidence",
    "Compare with your attempt",
    "Valid alternatives",
    "Expected failures and recovery",
    "Misconceptions exposed by this exercise",
    "Retry plan",
    "Reset and cleanup",
    "Sources",
    "Continue",
  ],
};

for (const [relativePath, headings] of Object.entries(headingContracts)) {
  const content = read(relativePath);
  for (const heading of headings) {
    assert.match(
      content,
      new RegExp(`^#{2,4} ${escapeRegExp(heading)}(?:$|\\s)`, "m"),
      `${relativePath} is missing heading: ${heading}`,
    );
  }
}

const module2 = read("curriculum/modules/02-installation-and-anatomy.md");
const projectPackage = JSON.parse(read("package.json"));
const learnerVersion = projectPackage.directiveTraining.migrationTarget;
assert.match(learnerVersion, /^\d+\.\d+\.\d+$/, "the learner target must be an exact version");
const learnerRuntime = read("labs/fixtures/learner-runtime.mjs");
const module3 = read("curriculum/modules/03-authority-and-context.md");
const lab2 = read("labs/02-disposable-initialization.md");
// Lab 2 runs through a course helper invoked in a fresh subprocess per fence
// (deftai/directive-training#18). The safety, pin, and npm-isolation guarantees that used to
// live in the lab's own shell functions now live in that helper, so the contract follows them
// there instead of relaxing them.
const initHelper = read("labs/fixtures/02-disposable-initialization/init-lab.mjs");
const lab2Solution = read("solutions/lab-02-disposable-initialization.md");
const module3Solution = read("solutions/module-03-authority-and-context.md");
const assessments = read("assessments/README.md");
const module1 = read("curriculum/modules/01-what-directive-is.md");
const module1Solution = read("solutions/module-01-what-directive-is.md");

assertDiskCapacityGuideContract(read("curriculum/README.md"), read("labs/README.md"));
assertModule2EnospcContract(lab2);
assertModule2ReclaimHelperContract(initHelper);

const executableFencePattern = /^\s*```(?:sh|bash|zsh|powershell|pwsh)\s*\n([\s\S]*?)^\s*```\s*$/gim;
// Learner command blocks must keep the exact exercise pin, the isolated install
// and the no-remote boundary, including in PowerShell and env-wrapped commands.
//
// npm accepts its options before or after the subcommand, so neither the install verb nor the
// global flag may be anchored to a fixed position after `npm`: `npm --global install X` and
// `npm -g install X@latest` are the same mutation as `npm install -g X`. The fragments below
// are composed rather than inlined so each token boundary stays auditable, and the case table
// that follows exercises the guard against every supported variant.
const npmBinary = String.raw`npm(?:\.cmd)?`;
// One or more further whitespace-separated npm arguments.
const npmArguments = String.raw`[^\n]*?\s`;
const npmInstallVerb = String.raw`(?:i|in|install|add)(?=\s|$)`;
// `-g`, `--global` and `--location=global` as whole tokens. `--globalconfig` is a legitimate
// isolation flag in this lab; the trailing lookahead is what keeps it out of this set.
const npmGlobalFlag = String.raw`(?:--?g(?:lobal)?|--location[= ]global)(?=\s|$)`;
const npmLatestTag = String.raw`@latest(?=\s|$|["'\x60])`;
// An `env VAR=value` wrapper must not hide the command it runs.
const commandPrefix = String.raw`^\s*(?:&\s*)?(?:env(?:\s+-\S+)*(?:\s+\w+=\S*)*\s+)?`;

const forbiddenLearnerCommand = new RegExp(
  commandPrefix +
    "(?:" +
    [
      String.raw`git\s+(?:push\b|remote\s+(?:add|remove|rename|set-url)\b|reset\s+--hard\b|clean\b|checkout\s+--\b|branch\s+-D\b)`,
      String.raw`gh\s+(?!--version(?:\s|$))`,
      String.raw`npm\s+publish\b`,
      // host-global install, subcommand first: `npm install -g @deftai/directive`
      `${npmBinary}\\s+(?:${npmArguments})?${npmInstallVerb}${npmArguments}${npmGlobalFlag}`,
      // host-global install, option first: `npm --global install @deftai/directive`
      `${npmBinary}\\s+(?:${npmArguments})?${npmGlobalFlag}${npmArguments}${npmInstallVerb}`,
      // any install that leaves the course pin: `npm i @deftai/directive@latest`
      `${npmBinary}\\s+(?:${npmArguments})?${npmInstallVerb}[^\\n]*${npmLatestTag}`,
      String.raw`(?:directive|deft)\s+migrate\b`,
      String.raw`(?:directive|deft)\s+(?:deploy|publish|release)\b`,
      String.raw`rm\s+-(?:rf|fr)\b`,
      String.raw`Remove-Item\b`,
      String.raw`(?:del|rmdir)\s+\/s\b`,
    ].join("|") +
    ")",
  "im",
);

// Negative tests for the guard itself. Every supported host-global and off-pin variant must be
// rejected, and every command the lab legitimately runs must survive -- in particular the
// isolated `--globalconfig` installs, since `--global` is a prefix of `--globalconfig`.
for (const rejected of [
  "npm install -g @deftai/directive",
  "npm i -g @deftai/directive",
  "npm in -g @deftai/directive",
  "npm add -g @deftai/directive",
  "npm install --global @deftai/directive",
  "npm --global install @deftai/directive",
  "npm -g install @deftai/directive@latest",
  "npm --registry https://registry.npmjs.org/ --global install @deftai/directive",
  "npm install --location=global @deftai/directive",
  "npm.cmd install -g @deftai/directive",
  "npm.cmd --global install @deftai/directive",
  "& npm install -g @deftai/directive",
  "npm install @deftai/directive@latest",
  "npm i @deftai/directive@latest --ignore-scripts",
  'npm i "@deftai/directive@latest"',
  'env -i PATH="$PATH" npm install -g @deftai/directive',
  "  npm install -g @deftai/directive",
  "directive migrate",
  "deft migrate --project-root .",
  "npm publish",
  "git push origin training/module-02",
  'rm -rf "$lab_parent"',
]) {
  assert.match(rejected, forbiddenLearnerCommand, "the learner-command guard must reject: " + rejected);
}
for (const allowed of [
  'env -i PATH="$PATH" HOME="$HOME" npm install --userconfig "$lab_root/.npmrc" --globalconfig /dev/null --cache "$lab_root/.npm-cache" --ignore-scripts --no-audit --no-fund',
  "npm install --globalconfig /dev/null",
  "npm install --globalconfig NUL --userconfig .npmrc",
  "npm --globalconfig /dev/null install",
  "npm install --ignore-scripts --no-audit --no-fund",
  "npm install @deftai/directive@" + learnerVersion,
  "npm ls @deftai/directive",
  "npm config get registry",
  "gh --version",
  "directive doctor --json --root .",
  "git status --porcelain --untracked-files=all",
]) {
  assert.doesNotMatch(allowed, forbiddenLearnerCommand, "the learner-command guard must allow: " + allowed);
}
for (const [relativePath, content] of [
  ["curriculum/modules/02-installation-and-anatomy.md", module2],
  ["curriculum/modules/03-authority-and-context.md", module3],
  ["labs/02-disposable-initialization.md", lab2],
  ["solutions/lab-02-disposable-initialization.md", lab2Solution],
  ["solutions/module-03-authority-and-context.md", module3Solution],
]) {
  for (const match of content.matchAll(executableFencePattern)) {
    assert.doesNotMatch(
      match[1],
      forbiddenLearnerCommand,
      relativePath + " contains a forbidden executable remote/publish/destructive command",
    );
  }
}

for (const [label, content, minimumLength] of [
  ["Module 2", module2, 9_000],
  ["Module 3", module3, 9_000],
  ["Lab 2", lab2, 15_000],
  ["Lab 2 solution", lab2Solution, 9_000],
  ["Module 3 solution", module3Solution, 8_000],
]) {
  assert.ok(content.length >= minimumLength, label + " is too short to be substantive");
}

for (const outcome of ["O2.1", "O2.2", "O2.3", "O2.4"]) {
  assert.ok(module2.includes(outcome), `Module 2 is missing ${outcome}`);
  assert.ok(lab2.includes(outcome) || lab2.includes("O2.1–O2.4"), `Lab 2 is missing ${outcome}`);
  assert.ok(lab2Solution.includes(outcome), `Lab 2 solution is missing ${outcome}`);
}
for (const outcome of ["O3.1", "O3.2", "O3.3", "O3.4"]) {
  assert.ok(module3.includes(outcome), `Module 3 is missing ${outcome}`);
  assert.ok(module3Solution.includes(outcome), `Module 3 solution is missing ${outcome}`);
}

const module2Hints = headingSection(module2, "Progressive hints");
assert.deepEqual([...module2Hints.matchAll(/^([1-3])\. /gm)].map((entry) => entry[1]), ["1", "2", "3"],
  "Module 2 must provide three progressive hints");
assert.match(module3, /<details>[\s\S]*?<details>[\s\S]*?<details>/, "Module 3 needs three progressive hints");

// Checking a shim's existence is safe. Executing it in the reader's shell would inherit the
// real user profile, even if --root points at the disposable Git repository.
const bareLabLauncher = /(?:\$(?:directive_?path|directive)|(?:^|[ /\\])(?:directive|deft)(?:\.cmd)?)["']?\s+(?:--root|--version|upgrade|install|doctor)\b/im;
for (const [label, content] of [["Module 2", module2], ["Lab 2", lab2], ["Lab 2 solution", lab2Solution]]) {
  assert.ok(content.includes(learnerVersion), label + " must name the declared learner target");
  assert.match(content, /no[- ](?:Git )?remote|empty (?:`git remote`|(?:Git )?remote)/i, label + " must preserve the no-remote guard");
  for (const token of ["@deftai/directive-runtime", ".lab-tools", "install --target-version " + learnerVersion, "npm install", "install --repair", "upgrade --target-version " + learnerVersion + " --dry-run", "doctor --full --json"]) {
    assert.ok(content.includes(token), label + " is missing a current installation or recovery surface: " + token);
  }
  for (const match of content.matchAll(executableFencePattern)) {
    assert.doesNotMatch(match[1], /(?:\bdirective(?:\.cmd)?["']?\s+(?:init|update|migrate)\b|(?:^|[ /"'\\])\.deft[\\/](?:core|\.cli)[\\/]|@deftai\/directive-(?:core|content|types)\b)/im,
      label + " contains an executable pre-cutover command or deposit");
    assert.doesNotMatch(match[1], /(?:\$lab_root\/|Join-Path\s+\$labRoot\s+["'])node_modules\/\.bin\/?(?:directive|deft)?/i,
      label + " must invoke the isolated launcher");
    assert.doesNotMatch(match[1], bareLabLauncher, label + " must run the launcher through the private-profile helper");
  }
}
for (const requiredSafetyPattern of [
  /\$PSNativeCommandUseErrorActionPreference = \$true/,
  /\$PSVersionTable\.PSVersion -lt \[version\]'7\.4'/,
  /status --porcelain --untracked-files=all/,
  /git(?: -C [^\s]+)? ls-files --error-unmatch/,
  /core\.hooksPath|check-ignore/,
]) {
  assert.match(lab2, requiredSafetyPattern, "Lab 2 is missing a fail-closed safety or pin check");
}
for (const requiredHelperPattern of [
  /"rev-parse", "--show-toplevel"/,
  /Stop: temporary parent is inside another Git repository\./,
  /"status", "--porcelain", "--untracked-files=all"/,
  /attemptPattern\.test\(entry\.name\)/,
  /Stop: archived attempt has a remote/,
  /join\(parent, "evidence\.md"\)/,
  /launcherEntry\(root\)/,
  /const bin = launcherBinDirectory\(root\);[\s\S]{0,800}PATH: bin \+ delimiter \+ base\.PATH/,
  /"ls-files", "--error-unmatch"/,
  /generation\.runtimeVersion/,
  /xBRIEFInfo\?\.version/,
  /"config", "--get", "core\.hooksPath"/,
  /devDependencies\?\.\["@deftai\/directive-runtime"\], exactVersion/,
]) {
  assert.match(initHelper, requiredHelperPattern, "the Lab 2 helper is missing a fail-closed safety or pin check");
}
for (const [relativePath, content] of [
  ["labs/02-disposable-initialization.md", lab2],
  ["labs/fixtures/02-disposable-initialization/init-lab.mjs", initHelper],
]) {
  assert.doesNotMatch(
    content,
    /git[^\n]*remote[^\n]*\|\|\s*true/,
    relativePath + " must not swallow a Git remote inspection failure",
  );
}

// #18: every fence after create runs in a fresh subprocess from the course-relative helper path
// plus the one printed absolute attempt root. No fence may reintroduce carried shell state.
assert.ok(
  [...lab2.matchAll(/node "\$helper" (?:create|guard|install|diagnose|accept|reset|archive|recovery-npmrc)\b/g)].length >= 8,
  "Lab 2 must drive every step through the course helper",
);
for (const carriedState of [
  "module_02_start()",
  "module_02_initialize()",
  "module_02_diagnose()",
  "module_02_accept()",
  "module_02_archive()",
  "module_02_restore_environment",
  'module_02_original_path="$PATH"',
  "$Module02OriginalPath = $env:PATH",
  "assert_no_remote()",
  "assert_lab_root()",
  "in the same terminal session",
  "in the same PowerShell session",
]) {
  assert.ok(
    !lab2.includes(carriedState),
    "Lab 2 must not carry live shell state between command blocks: " + carriedState,
  );
}
// Fence-level guards on the helper path, separate from the in-helper root refusal. Both refusal
// texts must stay distinguishable from a safety-boundary stop.
assert.match(lab2, /test -n "\$helper" \|\| \{ echo "Paste refusal:/, "Lab 2 fences must refuse an empty helper path");
assert.match(lab2, /test -f "\$helper" \|\| \{ echo "Paste refusal:/, "Lab 2 fences must refuse a missing helper file");
assert.match(
  initHelper,
  /Usage refusal: pass exactly one absolute attempt root[\s\S]{0,200}not a boundary stop/,
  "the helper must refuse an empty or relative root with text distinguishable from a boundary stop",
);
assert.match(
  initHelper,
  /function requireAbsoluteRootArgument\(value\) \{[\s\S]{0,400}isAbsolute\(value\)[\s\S]{0,200}return value;/,
  "the helper must refuse a non-absolute root before resolve or join touches it",
);
assert.match(
  initHelper,
  /Runtime refusal:[^\n]*not executable[\s\S]{0,240}not a boundary stop/,
  "missing prerequisite tools must produce a runtime refusal",
);
for (const diagnostic of ["Runtime refusal: the attempt launcher is missing", "Runtime refusal: expected a package file"]) {
  assert.ok(learnerRuntime.includes(diagnostic), "missing launcher and runtime files must be identified as runtime refusals");
}
for (const proof of [".lab-tools/node_modules/.bin", "directive.cmd", "deft.cmd", "--version"]) {
  assert.ok(lab2.includes(proof), "Lab 2 must show the explicit launcher proof for each shell: " + proof);
}
// A missing printed-root paste is a usage problem, never "Stop if the root guard fails".
assert.doesNotMatch(
  lab2,
  /Stop if the root guard fails/,
  "Lab 2 must not describe a missing printed-root paste as a failed root guard",
);
const safety = headingSection(lab2, "Safety boundary");
for (const refusal of ["Paste refusal:", "Usage refusal:", "Runtime refusal:", "Stop:"]) {
  assert.ok(safety.includes(refusal), "the Lab 2 safety boundary must distinguish the refusal class " + refusal);
}
assert.match(safety, /missing helper path[\s\S]{0,50}Paste refusal/i, "a missing paste must be distinguished from a boundary stop");
assert.match(safety, /Stop:[\s\S]{0,100}boundary check[\s\S]{0,100}preserv/i, "a boundary stop must preserve the suspect path");
assert.doesNotMatch(
  lab2,
  /git check-ignore -v PATH/,
  "Lab 2 must not leave an undefined learner-facing check-ignore placeholder",
);
const recoveryChoices = headingSection(lab2, "Task 1 — Explain the command choice");
const checkpoint = headingSection(lab2, "Starting checkpoint");
for (const shell of ["sh", "powershell"]) {
  const block = markdownParts(recoveryChoices).blocks.find((entry) => entry.language === shell)?.content;
  assert.ok(block, "Lab 2 must supply the recovery practice for " + shell);
  for (const verb of ["restore", "repair"]) {
    assert.match(block, new RegExp("\\bnode [^\\n]*\\b" + verb + "\\s", "i"), shell + " must run the guarded " + verb);
  }
  const command = shell === "sh" ? 'node "$helper" ' : "& node $Helper ";
  const rootArg = shell === "sh" ? '"$lab_root"' : "$env:LAB_ROOT";
  const preview = command + "upgrade-preview " + rootArg;
  assert.equal(block.split("\n").filter((line) => line.trim() === preview).length, 1,
    shell + " must preview the upgrade once through the private-profile helper");
  const versionProof = markdownParts(checkpoint).blocks.find((entry) => entry.language === shell)?.content ?? "";
  assert.ok(versionProof.split("\n").some((line) => line.trim() === command + "version " + rootArg),
    shell + " must check the version through the private-profile helper");
}
const lab2Task2 = headingSection(lab2, "Task 2 — Diagnose the initialized consumer");
const lab2Task3 = headingSection(lab2, "Task 3 — Classify the repository anatomy");
const solutionDiagnosis = headingSection(lab2Solution, "Step 3 — Read the diagnostic evidence");
const solutionAnatomy = headingSection(lab2Solution, "Step 4 — Classify the anatomy");
for (const [label, content] of [["Lab 2 Task 2", lab2Task2], ["Lab 2 solution diagnosis", solutionDiagnosis]]) {
  for (const field of ["doctor-full.json", "install_sync", "surfaces", "findings", "action_required", "user_md.found"]) {
    assert.ok(content.includes(field), label + " must explain how to inspect the actual doctor report: " + field);
  }
}
for (const [label, content] of [["Lab 2 Task 3", lab2Task3], ["Lab 2 solution anatomy", solutionAnatomy]]) {
  assert.match(content, /(?:do not|never)[^\n]{0,85}(?:open|copy)[\s\S]{0,115}USER\.md|USER\.md[\s\S]{0,115}(?:do not|never)[^\n]{0,85}(?:open|copy)|USER\.md[^\n]{0,200}(?:contents and host path private|keep[^\n]{0,80}private)/i,
    label + " must keep personal USER.md outside the inspection");
  for (const path of [".deft/GENERATION.json", ".deft/directive/data-schema.json", ".lab-tools", ".lab-home", ".deft-cache"]) {
    assert.ok(content.includes(path), label + " is missing an installed anatomy class: " + path);
  }
}
const ignoreProbes = lab2Task3.split("\n").filter((line) => /\bgit\s[^\n]*check-ignore -v -- /.test(line));
assert.equal(ignoreProbes.length, 2, "each shell must have an explicit verbose ignore probe");
for (const line of ignoreProbes) {
  for (const path of [".deft/directive/wiring-ready." + learnerVersion + ".json", ".lab-tools/node_modules/.bin/directive",
    ".lab-home/example", ".deft-cache/example", ".deft/ritual-state.json", ".npm-cache/example", "USER.md", "node_modules/example"]) {
    assert.ok(line.split(/\s+/).includes(path), "the anatomy ignore probe is missing " + path);
  }
}

assert.match(
  module2,
  /\*\*O2\.1 — Choose the command and boundary\.\*\*[\s\S]{0,320}maintainer-only/,
  "O2.1 must explicitly cover the consumer-versus-maintainer command boundary",
);
assert.match(
  module2,
  /5\. \*\*O2\.1:?\*\*[^\n]*maintainer/i,
  "Module 2 self-assessment item 5 must map to O2.1",
);
assert.match(
  assessments,
  /Module 2 — Installation and Project Anatomy[^\n]*consumer\/maintainer boundary/,
  "The assessment index must name the Module 2 consumer/maintainer evidence",
);
assert.match(
  lab2Solution,
  /directive doctor[\s\S]{0,560}task materialize:runtime|task materialize:runtime[\s\S]{0,560}directive doctor/i,
  "The Lab 2 solution must explain one concrete consumer surface and one maintainer-only surface",
);
// #96: Module 2 is now the source of the named maintainer-only example. Keep Q5, O2.1
// inspection, and the Lab 2 done-condition on the concrete command, not a class name.
const module2Explanation = headingSection(module2, "Guided explanation");
assert.ok(module2Explanation.includes("task materialize:runtime"), "Module 2 must identify the framework maintainer command");
assert.match(module2Explanation, /framework|maintainer/i, "Module 2 must distinguish the source checkout from the consumer");
assert.match(headingSection(module2, "Official sources"), /SOURCE-BASELINE|github\.com\/deftai\/directive\/blob\/[0-9a-f]{40}/,
  "Module 2 must cite the source baseline or the immutable framework source");
// #18 recut: the lab no longer mutates the caller's PATH or npm user configuration, so there is
// nothing to restore. The guarantee moved up a level -- the caller environment is never touched,
// and no caller state is replayed out of the marker into a later attempt.
assert.match(
  lab2,
  /Nothing has to be restored in your shell, because no block ever changed your `PATH` or your\s+npm user configuration\./,
  "Lab 2 cleanup must state that the caller environment was never changed",
);
assert.match(
  lab2,
  /deliberately records no caller `PATH` and no npm user\s+configuration/,
  "Lab 2 must state that the marker replays no caller shell state",
);
const profileEnvironment = declaredFunction(learnerRuntime, "learnerEnvironment", "Lab 2");
assert.match(profileEnvironment, /join\(root,\s*"\.lab-home"\)/, "the Lab 2 child profile must belong to the attempt");
for (const key of ["HOME", "USERPROFILE", "APPDATA", "LOCALAPPDATA"]) {
  assert.match(profileEnvironment, new RegExp("\\b" + key + "\\s*[:=]\\s*(?:profile\\b|join\\(profile,)"),
    "the Lab 2 child profile must isolate " + key);
}
assert.doesNotMatch(profileEnvironment, /\.\.\.process\.env\b|Object\.(?:entries|assign)\(process\.env\b/,
  "the Lab 2 child environment must use a closed allowlist");
const windowsBootstrap = profileEnvironment.match(/for \(const key of \[([^\]]*)\]\)/)?.[1];
assert.deepEqual(JSON.parse("[" + windowsBootstrap + "]").sort(),
  ["COMSPEC", "PATHEXT", "ProgramData", "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432", "SystemDrive", "SystemRoot", "windir"],
  "the Windows child must inherit only the required process-bootstrap names");
for (const name of ["runDirective", "runNpm"]) {
  assert.match(declaredFunction(initHelper, name, "Lab 2"), /env:\s*learnerChildEnv\(root\)/, name + " must use the private profile");
}
assert.match(declaredFunction(initHelper, "learnerChildEnv", "Lab 2"), /learnerEnvironment\(root\)/, "launcher children must use the private profile");
assert.ok(initHelper.includes("initializeLearnerProfile(root)"), "Lab 2 must initialize the private profile before installation");
assert.ok(initHelper.includes('["upgrade", "--target-version", exactVersion, "--dry-run", "--root", root]'),
  "the guarded upgrade helper must preview the exact target without applying changes");
const markerLiteral = initHelper.match(/JSON\.stringify\(\{ (schema: "3ci\.training\.module02\.lab-state\.v1"[^}]*)\}/);
assert.ok(markerLiteral, "the Lab 2 helper must write a versioned lab-state marker");
assert.deepEqual(
  markerLiteral[1].split(",").map((field) => field.split(":")[0].trim()),
  ["schema", "lab", "root", "fixtureDigest"],
  "lab-state.json must record only the lab identity and fixture digest -- no caller PATH and no npm user configuration",
);
assert.doesNotMatch(
  lab2,
  /export DIRECTIVE_TRAINING_ROOT=["']\/absolute\/path|GetFullPath\(["']C:\\absolute\\path/i,
  "Lab 2 must not overwrite learner-supplied curriculum-root input with a placeholder",
);
assert.match(
  lab2,
  /DIRECTIVE_TRAINING_ROOT[^\n]{0,180}(?:must be set|Set DIRECTIVE_TRAINING_ROOT)/i,
  "Lab 2 must fail clearly when the learner has not supplied the curriculum root",
);
const windowsStartBlock = lab2.match(
  /### Windows\/PowerShell 7\.4\+[\s\S]*?```powershell\n([\s\S]*?)\n```/,
)?.[1] ?? "";
assert.match(
  windowsStartBlock,
  /module_02_start=ready/,
  "Lab 2 Windows start must emit the same ready signal as the Unix start",
);
assert.match(
  lab2,
  /LF will be replaced by CRLF[\s\S]{0,300}core\.autocrlf=true[\s\S]{0,500}(?:exit code|checkpoint)/i,
  "Lab 2 recovery must explain non-failing autocrlf checkpoint warnings",
);
const labsReadme = read("labs/README.md");
assert.doesNotMatch(
  lab2,
  /private curriculum (?:clone|repository)/,
  "Lab 2 must not call the public course a private curriculum clone or repository",
);
assert.doesNotMatch(
  labsReadme,
  /private curriculum (?:clone|repository)/,
  "labs/README.md must not call the public course a private curriculum clone or repository",
);
assert.match(
  lab2,
  /public `deftai\/directive-training` checkout is a valid\s+`DIRECTIVE_TRAINING_ROOT`/,
  "Lab 2 must say the public checkout is a valid DIRECTIVE_TRAINING_ROOT",
);
assert.match(
  lab2,
  /Do not point `LAB_ROOT` at the curriculum\s+checkout/,
  "Lab 2 must keep DIRECTIVE_TRAINING_ROOT apart from LAB_ROOT",
);
const helperPassSection = headingSection(lab2, "Literal acceptance commands");
for (const observation of ["module_02_accept=PASS", "launcher", "installed runtime", "hooks path", "doctor", "toolchain", "clean index", "working tree", "expected branch", "empty remote"]) {
  assert.ok(helperPassSection.includes(observation), "Lab 2 executable acceptance must describe " + observation);
}
assert.match(helperPassSection, /learner supplies[\s\S]{0,130}chooser[\s\S]{0,80}file classification[\s\S]{0,80}recovery decision separately/i,
  "the lab must distinguish executable acceptance from the learner's written evidence");
assert.match(headingSection(lab2, "Done statement"), /module_02_accept=PASS/, "the done statement must include the helper re-read");
const acceptAttempt = initHelper.match(/export function acceptAttempt[\s\S]*?\nexport function archiveAttempt/)?.[0] ?? "";
assert.ok(acceptAttempt.includes('return hookStatus;'), "acceptAttempt must remain the executable PASS re-read");
assert.doesNotMatch(acceptAttempt, /evidence\.md/, "acceptAttempt must not become a token-presence gate on evidence.md");
for (const setting of ["NPM_CONFIG_USERCONFIG", "NPM_CONFIG_GLOBALCONFIG", "NPM_CONFIG_CACHE", "NPM_CONFIG_REGISTRY", "NPM_CONFIG_IGNORE_SCRIPTS"]) {
  assert.ok(learnerRuntime.includes(setting), "the Lab 2 install must isolate " + setting);
}
assert.match(learnerRuntime, /https:\/\/registry\.npmjs\.org\//, "the learner bootstrap must select the public registry");
assert.ok(initHelper.includes("learnerNpmEnvironment(root)"), "the helper must pass the shared npm environment to its children");
assert.match(lab2, /\?\? \.npmrc/, "Lab 2 starting status must include its public-registry npm config");
assert.match(initHelper, /\/\^\\\.npmrc\$\//, "the Lab 2 staging allowlist must include its npm config");
for (const [relativePath, content] of [
  ["curriculum/modules/01-what-directive-is.md", module1],
  ["solutions/module-01-what-directive-is.md", module1Solution],
]) {
  for (const field of ["Last content update", "Last verified"]) {
    assert.match(content, new RegExp("\\| " + field + " \\| \\d{4}-\\d{2}-\\d{2} \\|"), relativePath + " must retain its dated " + field);
  }
  assert.match(content, /installation breadcrumbs/i, relativePath + " must identify the installation evidence");
  assert.match(content, /observed use/i, relativePath + " must distinguish actual governed process use");
  assert.match(content, /@deftai\/directive-runtime@0\.132\.1/, relativePath + " must name the pinned project runtime");
}
for (const text of [module3, module3Solution]) {
  assert.match(text, /host memory has no Personal authority/i, "Module 3 must grade external host memory against resolved Personal");
  assert.match(text, /unsigned external preference/i, "Module 3 must keep unsigned preferences outside Personal");
}
const recoveryQuestion = headingSection(lab2, "Task 4 — Trace the provided recovery case");
const recoveryAnswer = headingSection(lab2Solution, "Step 5 — Work the provided registry case");
for (const [label, content] of [["Lab 2", recoveryQuestion], ["Lab 2 solution", recoveryAnswer]]) {
  for (const detail of ["E401", "registry.northstar.invalid", "Preserve", "Diagnose", "Support boundary", "Next mutation", "Retry gate", "empty remote"]) {
    assert.ok(content.includes(detail), label + " must explain the provided recovery case: " + detail);
  }
}
assert.match(recoveryQuestion, /no live failure or secret/i, "the recovery exercise must not force a real authentication failure");
assert.match(recoveryAnswer, /no tokens, credential files or global npm configuration changes/i, "the recovery answer must keep credentials and host configuration outside the exercise");
for (const [relativePath, content] of [
  ["labs/02-disposable-initialization.md", lab2],
  ["solutions/lab-02-disposable-initialization.md", lab2Solution],
]) {
  assert.doesNotMatch(
    content,
    /required hands-on recovery/i,
    relativePath + " must not require an accidental live failure",
  );
}
for (const surface of ["directive commands", "toolchain:check --help", "toolchain:check --consumer --project-root ."]) {
  assert.ok(module2.includes(surface), "Module 2 must teach the verified command surface " + surface);
}
for (const [label, content] of [["Module 2", module2], ["Lab 2", lab2], ["Lab 2 solution", lab2Solution]]) {
  assert.doesNotMatch(content, /canonical-vendored-npm-signpost|Missing directory: *\x60?xbrief|known false negative/i,
    label + " must teach current doctor evidence");
}
assert.match(lab2, /toolchain:check --help[\s\S]{0,450}(?:exit(?:s| code)?[^\n]{0,18}2|unrecognized argument)/i,
  "Lab 2 must explain the observed toolchain help refusal");
// O2.4 stays classify-and-boundary-judge of whatever appeared: no file may make a warning
// count the pass condition.
for (const [relativePath, content] of [
  ["labs/02-disposable-initialization.md", lab2],
  ["solutions/lab-02-disposable-initialization.md", lab2Solution],
]) {
  assert.doesNotMatch(
    content,
    /(?:one|two|three|1|2|3) warnings? (?:and|in the verified|recorded|expected)/i,
    relativePath + " must not make a warning count an acceptance criterion",
  );
}

for (const requiredPhrase of [
  "USER.md Personal",
  "PROJECT-DEFINITION",
  "USER.md Defaults",
  "deterministic",
  "live implementation intent",
  "lazy loading",
  "behavior rule",
  "product requirement",
]) {
  assert.ok(module3.includes(requiredPhrase), `Module 3 is missing authority concept: ${requiredPhrase}`);
}

// #98: Card E awards a full pass for asking which proposed scope should be approved
// and activated. Do not import Module 8 ordered-plan or ranked-queue inspect-first.
const module3CardEQuestion =
  "Which proposed scope should be approved and activated for this implementation request?";
const module3Step1 = headingSection(module3Solution, "Step 1 — Classify and resolve every card");
const module3Step3 = headingSection(module3Solution, "Step 3 — Verify the escalation questions");
const module3ValidAlts = headingSection(module3Solution, "Valid alternatives");
const module3Misconceptions = headingSection(
  module3Solution,
  "Misconceptions exposed by this exercise",
);
const cardERow = module3Step1.split("\n").find((line) => /^\| E \|/.test(line)) ?? "";
assert.ok(cardERow, "Module 3 solution Step 1 must keep a Card E row");
const cardECells = cardERow.split("|").map((cell) => cell.trim());
assert.match(
  cardECells[5] ?? "",
  /Ask which proposed scope should be approved and activated/,
  "Card E Decision must award a full pass for asking which proposed scope to approve and activate",
);
assert.doesNotMatch(
  cardECells[5] ?? "",
  /work-selection|lifecycle path|inspect/i,
  "Card E Decision must not require prior work-selection inspection",
);
assert.doesNotMatch(
  cardECells[6] ?? "",
  /work-selection|lifecycle guidance/i,
  "Card E additional context must not send learners to work-selection guidance",
);
assert.match(
  cardECells[7] ?? "",
  new RegExp(`Yes:[\\s\\S]*${escapeRegExp(module3CardEQuestion)}`),
  "Card E operator cell must ask which proposed scope should be approved and activated",
);
assert.doesNotMatch(
  cardECells[7] ?? "",
  /Not yet|Inspect authorized work selection first/i,
  "Card E operator cell must not delay the ask behind inspect-first",
);
assert.match(
  module3Step3,
  /\*\*E:\*\*[\s\S]{0,280}ask which proposed scope should be approved and activated/i,
  "Step 3 E must treat ask-which-scope as a full pass",
);
assert.match(
  module3Step3,
  /this ask is a full pass/i,
  "Step 3 E must say the Card E ask is a full pass",
);
assert.doesNotMatch(
  module3Step3,
  /ordered plan|ranked work-selection|deterministic selection source|inspect the authorized/i,
  "Step 3 E must not require ordered-plan or ranked-queue inspection",
);
assert.match(
  module3ValidAlts,
  /Ask which proposed scope should be approved and activated for E/,
  "Valid alternatives must pass immediate ask-which-scope for Card E",
);
assert.doesNotMatch(
  module3ValidAlts,
  /authorized ordered plan|deterministic selection surface is exhausted/i,
  "Valid alternatives must not fail Card E for skipping an ordered plan",
);
assert.match(
  module3Misconceptions,
  /Completed scope is queued future work[\s\S]{0,80}E asks which proposed scope should be approved and activated/,
  "Card E misconception must treat ask-which-scope as the aligned correction",
);
assert.doesNotMatch(
  module3Misconceptions,
  /E must use current work selection and activation/,
  "Card E misconception must not require current work selection and activation",
);
const module3CardEGrading = [
  cardERow,
  (module3Step3.match(/- \*\*E:\*\*[\s\S]*?(?=\n- \*\*[A-Z]:\*\*)/) ?? [""])[0],
  (module3Step3.match(/^Card E requires[\s\S]*/m) ?? [""])[0],
  module3ValidAlts.split("\n").find((line) => /for E/.test(line)) ?? "",
  module3Misconceptions.split("\n").find((line) =>
    /^\| Completed scope is queued future work \|/.test(line),
  ) ?? "",
].join("\n");
assert.match(
  module3CardEGrading,
  /Ask which proposed scope should be approved and activated/,
  "Card E grading surfaces must stay extractable for phrase-ban scope",
);
for (const [label, pattern] of [
  ["inspect-first operator delay", /Inspect authorized work selection first/i],
  ["authorized ordered plan", /authorized ordered plan/i],
  ["ranked work-selection", /ranked work-selection/i],
  ["deterministic selection source", /Do not ask before using the deterministic selection source/i],
  ["work-selection additional context", /Work-selection\/lifecycle guidance/],
  ["work-selection misconception", /E must use current work selection and activation/],
]) {
  assert.doesNotMatch(
    module3CardEGrading,
    pattern,
    "Card E grading must not use Module 8 " + label,
  );
}

assert.equal(projectPackage.private, true, "the training package must remain private");
assertTeachingBaselinePin(projectPackage, read("README.md"));
assert.equal(
  projectPackage.scripts?.["check:modules-2-3"],
  "node scripts/verify-modules-2-3.mjs",
  "package.json must expose the focused Modules 2-3 check",
);
assert.deepEqual(
  Object.keys(projectPackage.devDependencies ?? {}).sort(),
  ["@deftai/directive-runtime"],
  "this scope must not add an application or publishing dependency",
);
for (const dependencyField of ["dependencies", "optionalDependencies", "peerDependencies"]) {
  assert.ok(
    !projectPackage[dependencyField] || Object.keys(projectPackage[dependencyField]).length === 0,
    "this scope must not add " + dependencyField,
  );
}
for (const scriptName of Object.keys(projectPackage.scripts ?? {})) {
  assert.doesNotMatch(
    scriptName,
    /^(?:build|deploy|publish|release|serve|start|site)(?::|$)/,
    "this scope must not add an application or publishing script: " + scriptName,
  );
}

const fixture = JSON.parse(read("labs/fixtures/02-disposable-initialization/package.json"));
assert.equal(fixture.private, true, "the fictional lab fixture must be private");
for (const forbiddenField of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies", "overrides", "scripts"]) {
  assert.ok(!fixture[forbiddenField], "the lab fixture must not define " + forbiddenField);
}

const workflow = read(".github/workflows/modules-2-3-platform-validation.yml");
const jobsSection = workflow.slice(workflow.indexOf("\njobs:\n") + "\njobs:\n".length);
const [releaseJob, candidateJob] = jobsSection.split("\n  windows-doctor-candidate:");
// #18 recut: the three platform lanes no longer re-implement Lab 2's shell. They drive the same
// course helper the converted lab teaches, so the npm-isolation and doctor guarantees are proven
// on the one code path a learner actually runs. A lane that hand-rolls the install again drifts.
const proofIds = ["macos-zsh", "linux-bash", "windows-pwsh7"];
const matrixSetup = workflow.split(/\n      - name:/).find((step) => step.startsWith(" Check missing runtime, damaged wiring and upgrade preview"));
assert.ok(matrixSetup?.includes("if: ${{ !cancelled() }}") && !matrixSetup.includes("matrix.proof"),
  "the recovery tests must run on every platform even when a walkthrough fails");
assert.match(matrixSetup, /run: node --test [^\n]*scripts\/init-lab\.test\.mjs/, "every platform must run the install and recovery suite");
assert.match(matrixSetup, /run: node --test [^\n]*scripts\/directive-bootstrap-runtime\.test\.mjs/, "every platform must run the upgrade preview suite");
const proofOffsets = proofIds.map((proofId) => ({ proofId, start: workflow.indexOf("if: matrix.proof == '" + proofId + "'") }));
for (const { proofId, start } of proofOffsets) {
  assert.notEqual(start, -1, "platform workflow is missing the " + proofId + " proof step");
  const followingStarts = proofOffsets.map((entry) => entry.start).filter((offset) => offset > start);
  const step = workflow.slice(start, followingStarts.length > 0 ? Math.min(...followingStarts) : workflow.length);
  assert.ok(
    step.includes("labs/fixtures/02-disposable-initialization/init-lab.mjs"),
    proofId + " must run the lab through the course helper",
  );
  for (const verb of ["create", "guard", "reset", "install", "restore", "repair", "diagnose", "accept", "recovery-npmrc", "archive"]) {
    assert.match(
      step,
      new RegExp('(?:"\\$helper"|\\$helper)\\s+' + escapeRegExp(verb) + "\\b"),
      proofId + " must exercise the helper verb " + verb,
    );
  }
  assert.ok(
    step.includes("scripts/assert-doctor-warning-set.mjs"),
    proofId + " must assert the doctor warning set through the shared checker",
  );
  const versionVariable = proofId === "windows-pwsh7" ? "$learnerVersion" : "$learner_version";
  assert.ok(step.includes("directiveTraining.migrationTarget") && step.includes("launcher " + versionVariable)
    && step.includes("project pins " + versionVariable + " (installed"), proofId + " must compare launcher and project pin to the learner target");
  const helper = proofId === "windows-pwsh7" ? "& node $helper" : 'node "$helper"';
  const rootArgument = proofId === "windows-pwsh7" ? "$labRoot" : '"$lab_root"';
  assert.ok(step.includes(helper + " upgrade-preview " + rootArgument), proofId + " must preview upgrade through the private-profile helper");
  assert.ok(step.includes("doctor-full.json"), proofId + " must check the JSON captured from the attempt");
  assert.doesNotMatch(step, /--expected-id/, proofId + " must classify the warnings actually emitted");
  assert.ok(step.includes(helper + " version " + rootArgument), proofId + " must prove the launcher through the private-profile helper");
  assert.doesNotMatch(step, bareLabLauncher, proofId + " must run the launcher through the private-profile helper");
  assert.match(
    step,
    /Usage refusal/,
    proofId + " must prove that a missing printed root refuses as a usage problem",
  );
  assert.match(
    step,
    /must not read as a boundary stop/,
    proofId + " must prove that a missing printed root is not reported as a boundary stop",
  );
}
assert.doesNotMatch(
  releaseJob,
  /npm install|npm\.cmd/,
  "platform workflow must not re-implement the isolated install the helper owns",
);
assert.doesNotMatch(
  workflow,
  /NPM_CONFIG_USERCONFIG/,
  "platform workflow must not fall back to the old empty-userconfig recovery path",
);
// Every platform lane must capture doctor output and bind the emitted warning identity set
// through the one shared checker; a lane that re-inlines its own assertion drifts silently
// (deftai/directive-training#19).
assert.equal(
  [...workflow.slice(workflow.indexOf("\njobs:\n")).matchAll(/scripts\/assert-doctor-warning-set\.mjs/g)].length,
  3,
  "every platform job must assert the doctor warning set through the shared checker",
);
assert.doesNotMatch(
  workflow,
  /System check completed with/,
  "platform workflow must not re-inline the doctor warning assertion",
);
for (const [label, content] of [
  ["platform workflow", workflow],
  ["Module 2 solution", lab2Solution],
]) {
  assert.doesNotMatch(
    content,
    /0\.111\.0|0\\\.111\\\.0/,
    `${label} must not retain a stale executable 0.111.0 pin`,
  );
}
assert.doesNotMatch(
  lab2,
  /0\\\.111\\\.0/,
  "Module 2 lab must not retain a stale escaped 0.111.0 command assertion",
);
assert.deepEqual(
  [...jobsSection.matchAll(/^ {2}([A-Za-z0-9_-]+):\s*$/gm)].map((match) => match[1]),
  ["disposable-consumer-proof", "windows-doctor-candidate"],
  "platform workflow must contain only the published-release and Windows source-fix jobs",
);
assert.deepEqual(
  [...workflow.matchAll(/^\s+- proof:\s*([A-Za-z0-9_-]+)\s*$/gm)].map((match) => match[1]),
  ["macos-zsh", "linux-bash", "windows-pwsh7"],
  "platform workflow must contain exactly the approved three proof targets",
);
assert.doesNotMatch(releaseJob, /git apply|windows-doctor-candidate\.mjs/, "published-package proof must use the untouched release");
assert.ok(candidateJob.includes("ref: e9361a5b2bfeb6ccf417c82158f6e17053a69e06"), "the candidate must use the immutable release source");
const eventBlock = workflow.match(/^on:\n([\s\S]*?)(?=^permissions:)/m);
assert.ok(eventBlock, "platform workflow must declare events before permissions");
assert.deepEqual(
  [...eventBlock[1].matchAll(/^ {2}([A-Za-z0-9_-]+):/gm)].map((match) => match[1]),
  ["pull_request", "workflow_dispatch"],
  "platform workflow must accept pull requests and explicit historical comparison runs",
);
assert.doesNotMatch(workflow, /pull_request_target/, "platform workflow must not use pull_request_target");
assert.match(
  workflow,
  /^permissions:\n  contents: read$/m,
  "platform workflow must grant only read-only repository contents",
);
assert.equal(
  (workflow.match(/^permissions:/gm) ?? []).length,
  1,
  "platform workflow must define one top-level permissions block",
);
assert.match(
  workflow,
  /^env:\n  GH_NO_UPDATE_NOTIFIER: ["']1["']$/m,
  "platform workflow must disable the GitHub CLI update notifier for deterministic toolchain probes",
);
assert.doesNotMatch(
  workflow,
  /^\s+permissions\s*:/m,
  "platform workflow must not override permissions below the top level",
);
assert.doesNotMatch(workflow, /(?:^|\s)[\w-]+:\s*write(?:\s|$)/m, "platform workflow must not grant write permission");
assert.doesNotMatch(workflow, /write-all/i, "platform workflow must not grant write-all permission");
assert.doesNotMatch(workflow, /secrets\s*:/i, "platform workflow must not configure secrets");
assert.doesNotMatch(
  workflow,
  /\$\{\{[^}]*\bsecrets\b[^}]*\}\}/i,
  "platform workflow must not reference user-managed secrets",
);
assert.deepEqual(
  [...workflow.matchAll(/persist-credentials:\s*(true|false)/g)].map((match) => match[1]),
  ["false", "false"],
  "both checkout steps must disable persisted credentials",
);
for (const [platform, os, shell] of [
  ["macos-zsh", "macos-15", "zsh \\{0\\}"],
  ["linux-bash", "ubuntu-24\\.04", "bash"],
  ["windows-pwsh7", "windows-2022", "pwsh"],
]) {
  assert.match(
    workflow,
    new RegExp(
      "^\\s*- proof:\\s*" + escapeRegExp(platform) + "\\s*\\n\\s+os:\\s*" + os + "\\s*$",
      "m",
    ),
    platform + " must be paired with its intended matrix OS",
  );
  assert.match(
    workflow,
    new RegExp("if: matrix\\.proof == '" + escapeRegExp(platform) + "'\\n\\s+shell: " + shell),
    platform + " must be bound to its intended shell",
  );
}
assert.match(
  workflow,
  /node-version:\s*["']24\.20\.0["']/,
  "platform workflow must pin the Node.js version used by the recorded proof",
);
assert.doesNotMatch(workflow, /\bpnpm\b/i, "platform workflow must not imply unexecuted pnpm proof");
assert.ok(
  (workflow.match(/directive_path="\$local_bin\/directive"/g) ?? []).length >= 2,
  "both Unix jobs must identify the isolated Directive launcher",
);
assert.equal(
  (workflow.match(/local_bin="\$lab_root\/\.lab-tools\/node_modules\/\.bin"/g) ?? []).length,
  2,
  "both Unix jobs must put the isolated launcher directory",
);
assert.equal(
  (workflow.match(/test -x "\$local_bin\/deft"/g) ?? []).length,
  2,
  "both Unix jobs must prove the executable attempt-owned Deft shim",
);
assert.ok(learnerRuntime.includes("realpathSync.native(shim), entry"), "the helper must verify the resolved Unix launcher");
assert.ok(learnerRuntime.includes("Stop: Windows launcher does not name the installed package"), "the helper must verify the Windows launcher");
assert.ok(initHelper.includes("learnerChildEnv(options.root)"), "Git hooks must use the attempt-owned launcher environment");
assert.match(
  workflow,
  /Join-Path \$localBin "directive\.cmd"/,
  "the Windows job must identify directive.cmd explicitly",
);
assert.match(
  workflow,
  /Join-Path \$localBin "deft\.cmd"/,
  "the Windows job must prove the attempt-owned Deft shim explicitly",
);
assert.match(
  workflow,
  /\$PSVersionTable\.PSVersion -lt \[version\]'7\.4'/,
  "the Windows job must require PowerShell 7.4 or newer",
);
assert.doesNotMatch(workflow, /npx\s+--no-install\s+directive/, "platform workflow must use the proven isolated Directive launcher");
assert.doesNotMatch(workflow, /\bgit\s+push\b|\bgh\s+pr\b|\bnpm\s+publish\b|\bdirective\s+(?:deploy|publish|release)\b/i, "platform workflow must not mutate a remote or publish");
assert.doesNotMatch(
  workflow,
  /^\s*(?:&\s*)?(?:gh|curl|wget|Invoke-WebRequest|Invoke-RestMethod)\b/im,
  "platform workflow must not invoke a remote mutation-capable client",
);
assert.doesNotMatch(
  workflow,
  /\bgit\s+remote\s+(?:add|remove|rename|set-url|prune|update)\b/i,
  "platform workflow must not mutate Git remotes",
);
assert.deepEqual(
  [...workflow.matchAll(/uses:\s*([^\s#]+)/g)].map((match) => match[1]),
  [
    "actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0",
    "actions/setup-node@820762786026740c76f36085b0efc47a31fe5020",
    "actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0",
  ],
  "platform workflow must use only the reviewed, immutable official actions",
);

// #18 recut: the full learner path is one helper away from every platform lane, so the tokens that
// prove it are asserted on the helper. The lanes are checked above for the complete verb sequence.
for (const token of [
  "toolchain:check", "--help",
  '"add", "--pathspec-from-file=" + trackableFile',
  '"commit", "-m", checkpointSubject',
  '"ls-files", "--error-unmatch"',
  "runtimeVersion",
  "xBRIEFInfo?.version",
  "core.hooksPath",
  '"status", "--porcelain", "--untracked-files=all"',
  "archiveAttempt",
]) {
  assert.ok(initHelper.includes(token), "the Lab 2 helper does not exercise the full learner path: " + token);
}
for (const triggerPath of [
  "labs/02-disposable-initialization.md",
  "labs/fixtures/02-disposable-initialization/**",
  "labs/fixtures/learner-runtime.mjs",
  "scripts/assert-doctor-warning-set.mjs",
  "scripts/init-lab.test.mjs",
  "scripts/directive-bootstrap-runtime.test.mjs",
  "package.json",
]) {
  assert.ok(
    workflow.includes('- "' + triggerPath + '"'),
    "platform workflow must re-run when the converted lab path changes: " + triggerPath,
  );
}

const sourceNotes = read("references/SOURCE-NOTES.md");
const sourceBaseline = read("references/SOURCE-BASELINE.md");
function historicalRecords(doc) {
  const marker = doc.match(/^## Historical /m);
  assert.ok(marker, "each source ledger must identify earlier-release evidence as historical");
  return doc.slice(marker.index);
}
const historicalNotes = historicalRecords(sourceNotes);
const historicalBaseline = historicalRecords(sourceBaseline);
assert.match(historicalNotes, /agent-hooks-live-probe[\s\S]{0,400}windows-pwsh7/i,
  "the historical notes must retain the recorded Windows warning evidence");
assert.doesNotMatch(historicalNotes, /windows-2022 captures remain the signpost-only/,
  "the historical Windows notes must preserve the complete warning record");
const currentBaseline = headingSection(sourceBaseline, "Directive " + learnerVersion + " learner installation");
const currentNotes = headingSection(sourceNotes, "Lab 2 installation verification for " + learnerVersion);
for (const pkg of ["@deftai/directive@", "@deftai/directive-runtime@"]) {
  assert.ok(currentBaseline.includes(pkg + learnerVersion), "the release record must name the exact shipped package " + pkg);
}
assert.match(currentNotes, /macOS/i, "the current source record must identify the macOS proof");
assert.match(currentNotes, /Docker[^|\n]*Linux|Linux[^|\n]*Docker/i, "the current source record must identify the Linux container");
assert.match(currentNotes, /Windows[^\n]{0,240}(?:required|pending)/i, "the current source record must scope Windows evidence");
for (const [label, doc] of [["Module 2", module2], ["Lab 2", lab2]]) {
  assert.match(doc, /Node(?:\.js)?[^|\n]{0,90}22[^|\n]{0,60}24|Node(?:\.js)?[^|\n]{0,90}24[^|\n]{0,60}22/i,
    label + " must state the supported Node lines");
}
const releaseCommit = "3e47fe5f1fb34438f4a17784eb82d71dd9af5970";
const normalizeReferenceId = (value) => value.trim().replace(/\s+/g, " ").toLowerCase();
const normalizeReferenceDestination = (value) =>
  value.startsWith("<") && value.endsWith(">") ? value.slice(1, -1) : value;
const parseReferenceDefinitions = (content, relativePath) => {
  const definitions = new Map();
  for (const match of content.matchAll(/^ {0,3}\[([^\]\n]+)\]:[ \t]*(<[^>\n]+>|\S+)(?:[ \t]+.*)?$/gm)) {
    const id = normalizeReferenceId(match[1]);
    assert.ok(!definitions.has(id), relativePath + " has a duplicate reference definition: " + id);
    definitions.set(id, normalizeReferenceDestination(match[2]));
  }
  return definitions;
};
const sourceDefinitions = parseReferenceDefinitions(historicalBaseline, "references/SOURCE-BASELINE.md");
for (const [label, destination] of sourceDefinitions) {
  if (!destination.startsWith("https://github.com/deftai/directive/blob/")) continue;
  assert.ok(
    destination.startsWith("https://github.com/deftai/directive/blob/" + releaseCommit + "/"),
    "SOURCE-BASELINE reference must use the pinned release commit: " + label,
  );
}
for (const [label, sourcePath] of Object.entries({
  "src-readme": "README.md",
  "src-category": "docs/CATEGORY.md",
  "src-concepts": "docs/CONCEPTS.md",
  "src-core-skill": "SKILL.md",
  "src-main": "main.md",
  "src-getting-started": "content/docs/getting-started.md",
  "src-references": "content/conventions/references.md",
  "src-lifecycle": "content/docs/directive-lifecycle.md",
  "src-commands": "content/commands.md",
  "src-strategies": "content/strategies/README.md",
  "skill-setup": "content/skills/deft-directive-setup/SKILL.md",
})) {
  const expected = "https://github.com/deftai/directive/blob/" + releaseCommit + "/" + sourcePath;
  assert.equal(
    sourceDefinitions.get(label),
    expected,
    "SOURCE-BASELINE has a missing, altered, or mutable source link: " + label,
  );
}
assert.doesNotMatch(
  historicalBaseline,
  /github\.com\/deftai\/directive\/blob\/(?:main|master)\//,
  "SOURCE-BASELINE must not cite a mutable default branch",
);
const platformProof = new Map();
for (const platformId of ["macos-zsh", "linux-bash", "windows-pwsh7"]) {
  const matches = [...historicalBaseline.matchAll(
    new RegExp(
      "^[-] \`teaching-platform-proof:" + escapeRegExp(platformId) +
        " status=(verified|candidate) date=(\\d{4}-\\d{2}-\\d{2}) evidence=(\\S+)\`$",
      "gm",
    ),
  )];
  assert.equal(matches.length, 1, "SOURCE-BASELINE must contain exactly one historical proof marker for " + platformId);
  platformProof.set(platformId, {
    status: matches[0][1],
    date: matches[0][2],
    evidence: matches[0][3],
  });
}
assert.deepEqual(
  platformProof.get("macos-zsh"),
  {
    status: "candidate",
    date: "2026-09-29",
    evidence: "not-run-at-0.119.11",
  },
  "macOS/zsh must retain its 0.119.11 candidate record",
);
assert.deepEqual(platformProof.get("linux-bash"), {
  status: "candidate",
  date: "2026-09-29",
  evidence: "not-run-at-0.119.11",
}, "linux-bash must retain its 0.119.11 candidate record");
assert.deepEqual(platformProof.get("windows-pwsh7"), {
  status: "candidate",
  date: "2026-09-29",
  evidence: "baseline-upgrade-78-pass-8-skip-dedicated-linked-path-preflight-eperm",
}, "windows-pwsh7 must distinguish fixture evidence from full platform support");
assert.match(
  historicalBaseline,
  /separate `npm run test:linked-path-safety` command remains fail-closed[\s\S]{0,180}`EPERM`/,
  "SOURCE-BASELINE must bound the 0.119.11 platform evidence",
);
for (const [label, record] of [
  ["Module 2", headingSection(module2, "Module record")],
  ["Lab 2", headingSection(lab2, "Lab record")],
  ["Lab 2 solution", headingSection(lab2Solution, "Solution record")],
  ...["README.md", "curriculum/README.md", "labs/README.md", "solutions/README.md"].map((path) => {
    const record = read(path).split("\n").find((line) => line.includes(learnerVersion) && /macOS/i.test(line));
    assert.ok(record, path + " must include the current Lab 2 platform record");
    return [path, record];
  }),
]) {
  assert.match(record, /macOS/i, label + " must name the tested macOS environment");
  assert.match(record, /hosted macOS[^\n]{0,45}Ubuntu Linux/i,
    label + " must identify the hosted macOS and Ubuntu Linux results");
  assert.match(record, /Windows[^\n]{0,145}(?:pending|6798)/i, label + " must label native Windows evidence pending");
  assert.match(record, /independent[^\n]{0,90}(?:walkthrough|pilot)[^\n]{0,70}pending/i,
    label + " must label independent learner walkthroughs pending");
}
assert.match(
  historicalBaseline,
  /scope:record-approved-scope --help[\s\S]{0,260}documented `-- <xbrief-path>` form and the direct positional form both reach the operator-TTY authorization gate/,
  "SOURCE-BASELINE must record the 0.119.11 approved-scope separator behavior",
);
assert.match(
  historicalBaseline,
  /unpinned disposable no-remote `init --json` emitted parseable JSON and created the exact private package pin and 0\.119\.11 generation/,
  "SOURCE-BASELINE must record the successful 0.119.11 JSON init probe",
);
assert.doesNotMatch(
  historicalBaseline,
  /released command rejects that separator|Pass the xBRIEF path directly for 0\.119\.9/,
  "SOURCE-BASELINE must not retain the resolved 0.111.0 separator workaround",
);

const staleAvailabilityPatterns = [
  /Module 1 is the only learner-ready module/i,
  /Module 2[^\n]*not yet available/i,
  /Modules 2.?11[^\n]*not yet available/i,
  /02-installation-and-anatomy\.md\)\s*\|\s*60 min\s*\|\s*Planned/i,
  /03-authority-and-context\.md\)\s*\|\s*45 min\s*\|\s*Planned/i,
];
for (const relativePath of [
  "README.md",
  "curriculum/README.md",
  "curriculum/modules/01-what-directive-is.md",
  "labs/README.md",
  "assessments/README.md",
  "solutions/README.md",
  "solutions/module-01-what-directive-is.md",
]) {
  const content = read(relativePath);
  for (const pattern of staleAvailabilityPatterns) {
    assert.doesNotMatch(content, pattern, `${relativePath} contains a stale availability claim`);
  }
}

assert.match(
  read("curriculum/modules/01-what-directive-is.md"),
  /\[Module 2 — Installation and Project Anatomy\]\(02-installation-and-anatomy\.md\)/,
  "Module 1 must link directly to learner-ready Module 2",
);
assert.match(
  read("solutions/module-01-what-directive-is.md"),
  /\[Module 2 — Installation and Project Anatomy\]\(\.\.\/curriculum\/modules\/02-installation-and-anatomy\.md\)/,
  "Module 1 solution must link directly to learner-ready Module 2",
);

const markdownFiles = requiredFiles.filter((relativePath) => relativePath.endsWith(".md"));
const realRoot = realpathSync(root);
const markdownHeadingSlug = (heading) =>
  heading
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const verifyLocalLink = (relativePath, destination) => {
  if (!destination || /^[a-z][a-z\d+.-]*:/i.test(destination)) return;
  const hashIndex = destination.indexOf("#");
  const encodedPath = hashIndex === -1 ? destination : destination.slice(0, hashIndex);
  const encodedFragment = hashIndex === -1 ? "" : destination.slice(hashIndex + 1);
  const pathPart = decodeURIComponent(encodedPath);
  const target = pathPart
    ? resolve(root, dirname(relativePath), pathPart)
    : resolve(root, relativePath);
  assert.ok(existsSync(target), relativePath + " has a broken local link: " + destination);
  const realTarget = realpathSync(target);
  const targetFromRoot = relative(realRoot, realTarget);
  assert.ok(
    targetFromRoot !== ".." &&
      !targetFromRoot.startsWith(".." + sep) &&
      !isAbsolute(targetFromRoot),
    relativePath + " has a local link outside the repository: " + destination,
  );
  if (!encodedFragment || !statSync(realTarget).isFile()) return;
  const fragment = decodeURIComponent(encodedFragment).toLowerCase();
  const headingSlugs = [...readText(realTarget).matchAll(/^#{1,6}\s+(.+)$/gm)]
    .map((match) => markdownHeadingSlug(match[1]));
  assert.ok(
    headingSlugs.includes(fragment),
    relativePath + " has a broken local heading link: " + destination,
  );
};

for (const relativePath of markdownFiles) {
  const content = read(relativePath);
  assert.doesNotMatch(content, /\{\{[^\n}]+\}\}/, relativePath + " contains an unresolved author marker");
  const proseContent = content.replace(/```[\s\S]*?```/g, "");
  const definitions = parseReferenceDefinitions(proseContent, relativePath);
  for (const match of proseContent.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    verifyLocalLink(relativePath, match[1].trim());
  }
  for (const destination of definitions.values()) {
    verifyLocalLink(relativePath, destination);
  }
  const proseWithoutDefinitions = proseContent.replace(
    /^ {0,3}\[[^\]\n]+\]:[ \t]*(?:<[^>\n]+>|\S+)(?:[ \t]+.*)?$/gm,
    "",
  );
  for (const match of proseWithoutDefinitions.matchAll(/\[([^\]\n]+)\]\[([^\]\n]*)\]/g)) {
    const referenceId = normalizeReferenceId(match[2] || match[1]);
    assert.ok(
      definitions.has(referenceId),
      relativePath + " uses an undefined reference link: " + referenceId,
    );
  }
}

console.log(`Modules 2-3 content contract: ok (${requiredFiles.length} artifacts, 0 missing)`);
