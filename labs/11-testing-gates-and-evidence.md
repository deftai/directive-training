# Lab 11 — Testing, Gates, and Evidence

## Lab record

| Field | Value |
| --- | --- |
| Stable ID | `lab-11-testing-gates-and-evidence` |
| Status | Learner-ready draft |
| Suggested first attempt | 35 minutes |
| Directive baseline | Attempt-local launcher `@deftai/directive@0.132.1` and locked project `@deftai/directive-runtime@0.132.1`. [Source baseline](../references/SOURCE-BASELINE.md) |
| Source module | [Module 11 — Testing, Gates, and Evidence](../curriculum/modules/11-testing-gates-and-evidence.md) |
| Fixture | [`fixtures/11-testing-gates-and-evidence`](fixtures/11-testing-gates-and-evidence/) |
| Platform evidence | Published shell walkthroughs remain candidates. See the [platform ledger](../references/SOURCE-NOTES.md) for the Windows full-doctor exception. |

Install records the private launcher and project runtime. The current session ritual and active-scope readiness must pass before the red test edit.

## Goal and done condition

Add average behavior test-first, retain a `red -> green -> refactor` record, run literal acceptance and forward coverage separately, diagnose the seeded aggregate failure, and repair only the governed quality record. You are done when `final.json` reports `PASS`, the diff contains three named work files, and gate-definition hashes remain unchanged.

## Fictional scenario

Northstar's local numeric-summary module returns a count and total. The active story asks for an average, including `null` for an empty sample. The repository also requires a quality record assembled from observed evidence before its aggregate gate can pass.

All names and values are fictional. No remote service, business repository, credential, deployment, or reviewer is involved.

## Environment and starting-state check

Use Node.js 22 or later, npm, Git, GitHub CLI (gh), Task, `uv`, and a resolvable Python interpreter (presence only; no version floor). Run these commands from the curriculum repository only to invoke the supplied helper; all exercise mutation occurs in the unique OS-temporary repository with no remote that it creates.

Before `create`, use the [shared capacity recipe](README.md#disk-capacity-and-enospc-recovery)
on this temporary volume. Measure the current attempt, one reset attempt, and npm
extraction slack for this environment; there is no universal 20 GB floor.

The guarded interface is `gates-lab.mjs create`, `gates-lab.mjs install`,
`gates-lab.mjs red`, `gates-lab.mjs green`, `gates-lab.mjs refactor`,
`gates-lab.mjs literal`, `gates-lab.mjs aggregate`, `gates-lab.mjs final`,
`gates-lab.mjs reset`, `gates-lab.mjs archive`, and `gates-lab.mjs reclaim`.
Use only the complete paths shown below when invoking those verbs.

```sh
set -eu
node --version
npm --version
git --version
gh --version
task --version
uv --version
python_command=
for python_name in python3 python; do
  python_search=$PATH
  while [ -n "$python_search" ]; do
    case "$python_search" in
      *:*)
        python_directory=${python_search%%:*}
        python_search=${python_search#*:}
        ;;
      *)
        python_directory=$python_search
        python_search=
        ;;
    esac
    [ -n "$python_directory" ] || continue
    python_candidate="$python_directory/$python_name"
    if [ -e "$python_candidate" ]; then
      python_command="$python_candidate"
      break 2
    fi
  done
done
if [ -z "$python_command" ]; then
  printf '%s\n' "Python is required for the Lab 11 isolated PATH." >&2
  exit 1
fi
"$python_command" --version
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs create
```

Copy the printed absolute repository path into a task-specific variable:

```sh
export LAB11_ROOT="/absolute/path/printed/by/the/helper"
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs guard "$LAB11_ROOT"
git -C "$LAB11_ROOT" branch --show-current
git -C "$LAB11_ROOT" remote
```

Expected: guard succeeds, the branch is `training/module-11`, and the remote command prints nothing.

## Safety boundary

The helper refuses mutation unless the target is the canonical `repo` inside one unique OS-temporary no-remote attempt, the branch is `training/module-11`, exactly one xBRIEF 0.8 story is active/running, and the launcher, project pin, lockfile and installed runtime agree on 0.132.1 after install.

Stage-specific work paths are:

- before red: `test/summary.test.mjs` only;
- between red and refactor: the frozen test plus `src/summary.mjs`;
- after the seeded aggregate failure: those two files plus `quality-record.json`.

Never edit `Taskfile.yml`, `gates-lab.mjs`, `safety.mjs`, `package.json`, `scripts/verify-quality-record.mjs`, the active xBRIEF acceptance definition, or the installed runtime. The helper checks their fingerprints. Do not add a remote or use broad reset/clean/delete commands.

## Starting checkpoint

Install the exact release and create the named clean commit:

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs install "$LAB11_ROOT"
git -C "$LAB11_ROOT" status --short --branch
```

Expected: the helper prints `OK: installed Directive 0.132.1`, the branch is `training/module-11`, and the worktree is clean. Installation uses a project-local npm cache and writes retained evidence outside the Git repository. Inspect `readiness.json` for the session start, gated ritual, ordinary story readiness and active xBRIEF preflight. All four exit 0 before the first test edit.

## Tasks

### Task 1 — Add the focused test and retain red

In `$LAB11_ROOT/test/summary.test.mjs`, replace the supplied instruction comment with:

```js
test("reports an average and handles an empty list", () => {
  assert.deepEqual(summarize([2, 4, 6]), { count: 3, total: 12, average: 4 });
  assert.deepEqual(summarize([]), { count: 0, total: 0, average: null });
});
```

Then run:

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs red "$LAB11_ROOT"
```

Expected: `EXPECTED_FAILURE`. The helper retains `red.json` and freezes the focused-test digest.

### Task 2 — Implement green, then refactor under green

Change only `$LAB11_ROOT/src/summary.mjs`. First add average directly to the returned object, preserving the existing validation, count, and total behavior. Then run:

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs green "$LAB11_ROOT"
```

Expected: `PASS`. Next refactor the same source so `count` and `average` are named local values while behavior remains unchanged:

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs refactor "$LAB11_ROOT"
```

Expected: `PASS`. The frozen test must not change.

### Task 3 — Run literal and forward evidence

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs literal "$LAB11_ROOT"
```

Expected: `PASS`. The helper runs the pinned `verify:ac` behavior and forward-coverage command separately and retains both results in `literal.json`.

The helper prints `PASS`. Inspect `literal.json.literalAcceptance.stdout` for the pinned
`verify:ac` PASS fragment. This is quoted evidence, not a step to type:

```text
verify:ac passed (#3284) [rung=derived]
Literal acceptance-command gate passed (#3284/#3267): 2 command(s) run verbatim
  ✓ npm run test:focused — exit 0 (expected 0)
  ✓ npm run check:behavior — exit 0 (expected 0)
AC-pass bank checkpoint required (finalize-on-green) (#3285)
unbounded budget — dual-stop still applies; bank is optional discipline
[deft ac-pass-banking] banked scope=northstar.testing.summary-average next=finalize_and_deepen had_surplus=true (#3285)
```

Classify that fragment:

- The two stored npm commands ran verbatim and exited 0. That is the literal-acceptance proof.
- `[rung=derived]` and the AC-pass-bank dual-stop lines are upstream 0.132.1 diagnostics, not
  Lab 11 closeout axes.

The story modifies an existing `.mjs` file. Its forward check reports `0 new source file(s) checked` and `not-measured`. In a second no-remote repository inside the attempt, the helper adds `double.js`. Missing test correspondence exits 1. A colocated `double.test.js` asserts that doubling 3 returns 6, runs successfully, and yields one checked source. Missing coverage data exits 0 with an advisory or 1 with `--enforce`. An empty Istanbul map (`{}`) supplies no measured branches or percentage. Record `NOT_MEASURED` in the quality record.

### Task 4 — Diagnose the seeded aggregate failure

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs aggregate "$LAB11_ROOT"
```

Expected: `EXPECTED_FAILURE`, with `quality:record` as the first failing subcheck and `quality record is incomplete` in the retained output. Do not change a gate.

The starter record is incomplete. Fill it from this closed field table, then run `final`.
Do not copy a helper `finalStatus` object as the fill procedure.

| Field | Starter | Required completed value |
| --- | --- | --- |
| `status` | `INCOMPLETE` | `COMPLETE` |
| `evidence.red` | `""` | `EXPECTED_FAILURE` |
| `evidence.green` | `""` | `PASS` |
| `evidence.refactor` | `""` | `PASS` |
| `evidence.literalAcceptance` | `""` | `PASS` |
| `evidence.forwardCoverage` | `""` | `NOT_MEASURED` |
| `evidence.firstFailingSubcheck` | `""` | `quality:record` |
| `evidence.repair` | `""` | `quality-record.json only` |
| `evidence.gateDefinitionsUnchanged` | `false` | `true` |

The completed object matches the explained Lab 11 solution Step 6 record:

```json
{
  "schema": "3ci.training.module11.quality-record.v1",
  "status": "COMPLETE",
  "evidence": {
    "red": "EXPECTED_FAILURE",
    "green": "PASS",
    "refactor": "PASS",
    "literalAcceptance": "PASS",
    "forwardCoverage": "NOT_MEASURED",
    "firstFailingSubcheck": "quality:record",
    "repair": "quality-record.json only",
    "gateDefinitionsUnchanged": true
  }
}
```

Update only `$LAB11_ROOT/quality-record.json` to those required completed tokens. Then run:

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs final "$LAB11_ROOT"
```

Expected: `PASS`.

## Checkpoints

| Checkpoint | Required observation | Retained file |
| --- | --- | --- |
| Ready | Clean checkpoint and four successful pre-mutation checks | `readiness.json` |
| Red | Focused exit `1`; assertion names average | `red.json` |
| Green | Same test digest; focused exit `0`; `{ count: 3, total: 12, average: 4 }` | `green.json` |
| Refactor | Source digest changes; behavior and test digest stay fixed | `refactor.json` |
| Literal | Two literal commands exit 0; correspondence rejects a missing test and accepts its repair; changed-branch coverage is unmeasured | `literal.json` |
| Aggregate red | First failure is `quality:record` | `aggregate-failure.json` |
| Final | Aggregate passes; work diff has three files; gate hashes are unchanged | `final.json` |

## Literal acceptance commands

The fictional active xBRIEF stores these commands:

```text
npm run test:focused
npm run check:behavior
```

The pinned `verify:ac` runner executes these safe commands verbatim. The lab's helper invokes it through the private launcher at `.lab-tools/node_modules/.bin` and the locked 0.132.1 project runtime. The aggregate `task check` is deliberately separate and broader.

The same PASS fragment lives in `literal.json.literalAcceptance.stdout`. Reuse the Task 3
quoted-evidence classification: the two npm commands are the literal-acceptance proof;
`[rung=derived]` and the AC-pass-bank dual-stop lines are upstream 0.132.1 diagnostics.

## Evidence bundle

Evidence is outside the repository in the attempt's sibling `evidence` directory:

- `red.json` — meaningful failure and frozen test digest;
- `green.json` — passing focused behavior and first source digest;
- `refactor.json` — passing behavior after a source-only structural change;
- `literal.json` — literal-acceptance and forward-coverage exits;
- `aggregate-failure.json` — first failing subcheck and unchanged gate fingerprints;
- `final.json` — passing aggregate, final three-file diff, and `gateDefinitionsUnchanged: true`.

Review the smallest relevant fields; do not publish full environment output.

## Progressive hints

1. Red needs one assertion about the missing average behavior, not a syntax failure.
2. Green changes the source; the test digest must match `red.json`.
3. Refactor names intermediate values but must not change the returned object.
4. Fill `quality-record.json` from the Task 4 field table. The starter object is `INCOMPLETE`; the completed tokens are `COMPLETE`, `EXPECTED_FAILURE`, `PASS`, `quality:record`, `quality-record.json only`, and `gateDefinitionsUnchanged: true`.

## Expected failures and recovery

| Failure | Cause | Recovery |
| --- | --- | --- |
| `Python is required for the Lab 11 isolated PATH.` | The starting-state probe found no resolvable `python3` or `python` before `create` | Install Python through the organization's approved path and re-run the starting-state fence. Do not reset; no attempt exists yet. |
| `Required executable not found` | The helper threw during `install` after `create`, so `node_modules` already exists | Preserve the leftover install-time token (the helper prefixes `Lab 11 stopped:`) and `reset`. Do not retry `install` in place. |
| `source changed before red evidence` | Implementation began before meaningful red | Preserve the attempt and use the reset helper for a fresh root |
| `focused test changed after the red checkpoint` | The comparison moved | Preserve the evidence and retry from a fresh attempt with the red test frozen |
| Literal safety refusal | The active command is not from the allowed test/check family | Use the untouched supplied active contract; do not alter the allowlist |
| Aggregate fails before `quality:record` | Focused, literal, or forward evidence regressed | Repair that work and rerun its stage before aggregate |
| `gate definition changed` | A comparison file or pinned gate changed | Preserve the attempt and start fresh; never copy the altered gate |
| Final quality mismatch | The record does not match the Task 4 field table | Repair `quality-record.json` only, using the published completed tokens; do not copy `finalStatus` from the six files |
| `ENOSPC` or “no space left on device” | The temporary volume cannot allocate the next write | Treat this as an environment stop. Do not retry `create`, `reset`, or Route A; use the bounded archive-reclaim sequence below. |

### Disk-full recovery

Lab 11 shares the `3ci-directive-lab-archive` container but its helper previews
only exact `3ci-directive-lab11-<unique>` children. From the curriculum root,
run the read-only preview; it creates no archive directory and works with zero
writable space:

```sh
helper="labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs"
node "$helper" reclaim
```

If preview prints nothing, remain environment-blocked until an operator frees
capacity. Otherwise copy one intended older destination exactly, then preserve
the live failed parent before allocating its replacement:

```sh
helper="labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs"
older_archive="/exact/older/lab11/archive/printed/by/reclaim"
node "$helper" reclaim --confirm "$older_archive"
failed_archive="$(node "$helper" archive "$LAB11_ROOT")"
fresh_root="$(node "$helper" reset "$failed_archive")"
node "$helper" guard "$fresh_root"
```

PowerShell uses the same verb order and exact paths with `$Helper`. Confirmed
apply revalidates immediately before deletion and rejects a live attempt, the
curriculum clone, a remote-bearing repository, a symlink, or an identity
mismatch. It deletes only the confirmed archive and that archive's local npm
cache. The live cache remains isolated and untouched until the same-volume
`archive` rename succeeds; only then does `reset` validate that archived
destination and allocate the fresh attempt. Never use a shared npm cache or an
empty launcher directory as the remedy.

## Reset to start

The reset route preserves the old attempt and creates a distinct guarded root:

```sh
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs reset "$LAB11_ROOT"
```

Copy the new printed path into a new task-specific variable. The original attempt and evidence remain available for diagnosis.

## Cleanup

Cleanup is recoverable archive, not deletion. Leave the attempt parent, then pass exactly one absolute root:

```sh
cd /path/to/the/curriculum-repository
node labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs archive "$LAB11_ROOT"
```

The helper moves the named attempt under the operating-system temporary `3ci-directive-lab-archive` directory. It refuses an implicit path, symlink, remote, wrong branch, or caller still inside the attempt parent.

## Native Windows PowerShell 7.4+ route

Run this from the curriculum repository. Keep one PowerShell session so `$LabRoot`
remains set. Do not paste these phases as one block. Make only the test, source,
and quality-record edits described by the corresponding tasks above. Every later
phase reuses the retained `$LabRoot`; do not create a new attempt.

**Phase A.** Create, guard, and install. The block prints `$LabRoot` and then
stops.

```powershell
$ErrorActionPreference = "Stop"
$CourseRoot = (Resolve-Path -LiteralPath .).Path
$Helper = Join-Path $CourseRoot "labs/fixtures/11-testing-gates-and-evidence/gates-lab.mjs"
$Launcher = Join-Path ([IO.Path]::GetTempPath()) ("3ci-lab11-launch-" + [guid]::NewGuid().ToString("N"))
[void](New-Item -ItemType Directory -Path $Launcher)
Set-Location -LiteralPath $Launcher
$PythonCommand = @('python', 'python3', 'py') | ForEach-Object {
  Get-Command $_ -CommandType Application -ErrorAction SilentlyContinue
} | Select-Object -First 1
if ($null -eq $PythonCommand) { throw 'Python is required for the Lab 11 isolated PATH.' }
& $PythonCommand.Source --version
if ($LASTEXITCODE -ne 0) { throw 'Python is required for the Lab 11 isolated PATH.' }
$LabRoot = ((& node $Helper create) | Out-String).Trim()
& node $Helper guard $LabRoot
& node $Helper install $LabRoot
Write-Output $LabRoot
```

Stay in this PowerShell session so `$LabRoot` remains set. Make only the Task 1
focused-test edit at `Join-Path $LabRoot "test/summary.test.mjs"`. Then paste
Phase B.

**Phase B.** Retain the meaningful red failure.

```powershell
& node $Helper red $LabRoot
```

Stay in this PowerShell session so `$LabRoot` remains set. Change only
`Join-Path $LabRoot "src/summary.mjs"` as specified in Task 2: add average to
the returned object. Then paste Phase C.

**Phase C.** Retain green.

```powershell
& node $Helper green $LabRoot
```

Stay in this PowerShell session so `$LabRoot` remains set. Change only
`Join-Path $LabRoot "src/summary.mjs"` again so `count` and `average` are named
locals, as specified in Task 2. Then paste Phase D. Do not run `refactor` on
the same source bytes that just passed `green`.

**Phase D.** Refactor, then run literal acceptance and the seeded aggregate
diagnosis.

```powershell
& node $Helper refactor $LabRoot
& node $Helper literal $LabRoot
$Aggregate = ((& node $Helper aggregate $LabRoot) | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or $Aggregate -notmatch "EXPECTED_FAILURE") { throw "The seeded quality-record diagnosis was not retained." }
```

Stay in this PowerShell session so `$LabRoot` remains set. Repair only
`Join-Path $LabRoot "quality-record.json"` from the Task 4 field table. Then
paste Phase E.

**Phase E.** Verify the unchanged aggregate, inspect evidence, reset, and
archive.

```powershell
& node $Helper final $LabRoot
if ($LASTEXITCODE -ne 0) { throw "Lab 11 final verification failed." }
$EvidenceRoot = Join-Path (Split-Path -Parent $LabRoot) "evidence"
foreach ($Name in "red.json", "green.json", "refactor.json", "literal.json", "aggregate-failure.json", "final.json") {
  if (-not (Test-Path -LiteralPath (Join-Path $EvidenceRoot $Name) -PathType Leaf)) { throw "Missing $Name" }
}
$FreshRoot = ((& node $Helper reset $LabRoot) | Out-String).Trim()
& node $Helper guard $FreshRoot
Set-Location -LiteralPath $CourseRoot
$Archive = ((& node $Helper archive $LabRoot) | Out-String).Trim()
if (-not (Test-Path -LiteralPath (Join-Path $Archive "repo") -PathType Container)) { throw "Archive is incomplete." }
```

The six evidence files must preserve the ordered red/green/refactor/literal/
aggregate/final sequence, with only `quality-record.json` repaired after diagnosis.

## Explained solution

After a good-faith attempt, use the [explained Lab 11 solution](../solutions/lab-11-testing-gates-and-evidence.md). Compare decisions and evidence, then retry the unmet outcome.

## Done statement

“I retained meaningful red, green, and refactor evidence with one frozen focused test; ran literal acceptance and forward coverage separately; observed `quality:record` as the seeded aggregate failure; repaired only `quality-record.json`; and reran the unchanged aggregate to `PASS` with unchanged gate-definition hashes.”
