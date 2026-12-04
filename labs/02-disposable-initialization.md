# Lab 2 — Initialize a Disposable Directive Consumer

## Lab record

| Field | Value |
| --- | --- |
| Stable ID | `lab-02-disposable-initialization` |
| Supports | Module 2 outcomes O2.1–O2.4 |
| Status | The walkthrough and recovery suite passed on hosted macOS/zsh and Ubuntu Linux/bash. Windows completed restore, repair, toolchain and archive with the full-doctor exception [#6798](https://github.com/deftai/directive/issues/6798). Independent learner walkthroughs are pending. [Evidence ledger](../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327) |
| Last verified | 2026-12-04 |
| Directive baseline | `@deftai/directive@0.132.7` launcher and `@deftai/directive-runtime@0.132.7` project pin |
| Estimated duration | 25–35 minutes |
| Fixture | [Northstar package](fixtures/02-disposable-initialization/package.json) and [stateless helper](fixtures/02-disposable-initialization/init-lab.mjs) |

## Goal and done condition

Create a no-remote Git repository and install Directive there. Your executable evidence ends with `module_02_accept=PASS` or the documented Windows exception. Complete the written command chooser, anatomy table and five-field recovery decision, then archive the parent. The [worked solution](../solutions/lab-02-disposable-initialization.md) supplies criteria for scoring the written rows.

## Fictional scenario

Northstar Route Checker has a package manifest and no application code. Its team wants a reproducible Directive setup before it begins work on a feature.

## Environment and starting-state check

### Required environment

Use Node.js 22 or 24, npm, Git, GitHub CLI, and zsh, bash or PowerShell 7.4+. Check `node --version`, `npm --version`, `git --version` and `gh --version`. Record the versions. The macOS helper replay used Node.js 24.20.0. No GitHub sign-in or personal token is needed. Use the public npm registry for both packages. If organizational policy prevents that access, record the block.

Budget temporary space for the current attempt, one fully installed reset attempt and npm extraction slack. Measure the sizes on your machine. There is no universal 20 GB floor. [Space and platform guidance](README.md)

### How this lab runs

Each executable block can run in a fresh shell. Start with `DIRECTIVE_TRAINING_ROOT`, the absolute path of your curriculum clone. The public `deftai/directive-training` checkout is a valid `DIRECTIVE_TRAINING_ROOT`. After `create`, also supply `LAB_ROOT`, its single absolute disposable path. Do not point `LAB_ROOT` at the curriculum checkout.

In a terminal use process environment variables. A coding host that starts a separate shell for every block must supply those values again for each invocation. Blocks resolve the helper afresh. They never require an earlier block's `cd`, aliases or shell functions. In a normal terminal you can obtain the clone path with `git rev-parse --show-toplevel` while in the course clone, then run the lab from a neutral directory. Record only the printed path after `lab_root=` as the value for `LAB_ROOT`.

### macOS/zsh and Linux/bash — candidate walkthroughs

In a separate command, export `DIRECTIVE_TRAINING_ROOT` with the absolute path of your
curriculum clone. The block below reads and validates that learner-supplied value; it
does not replace it with an authoring placeholder.

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path; this is a missing paste, not a boundary stop" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper; this is a missing paste, not a boundary stop" >&2; exit 2; }
lab_root="$(node "$helper" create)"
printf 'lab_root=%s\n' "$lab_root"
echo "module_02_start=ready"
```

Now export that exact printed path as `LAB_ROOT`. Supply both environment variables to every later block.

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path; this is a missing paste, not a boundary stop" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper; this is a missing paste, not a boundary stop" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" guard "$lab_root"
git -C "$lab_root" status --short
git -C "$lab_root" branch --show-current
git -C "$lab_root" remote
```

Required starting status, in lexical order:

```text
?? .gitignore
?? .npmrc
?? package.json
```

No other path may appear. Continue only after `module_02_start=ready` and a clean guard.
`git branch --show-current` must print `training/module-02`. The remote list must be empty.

The helper wrote the attempt's public-registry npm configuration for you. Read it once so you
know what the install is isolated to:

```text
registry=https://registry.npmjs.org/
audit=false
fund=false
ignore-scripts=true
```

The evidence note is `evidence.md` in the attempt's parent directory, beside the attempt and
outside its Git working tree. The marker file `lab-state.json` sits next to it and records the
attempt root and the fixture digest. It deliberately records no caller `PATH` and no npm user
configuration: nothing about the shell that created the attempt is replayed into a later one.

### Windows/PowerShell 7.4+ — candidate walkthrough

The hosted Windows runner installed 0.132.7 and created its checkpoint. Full doctor then reported a timeout in its Restricted PowerShell probe. The Windows instructions record the [known doctor exception](#windows-doctor-exception-6798) and let you complete the remaining checkpoints. [Windows run and diagnostics](../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327)

Before pasting the block, set the process environment variable
`DIRECTIVE_TRAINING_ROOT` to the absolute path of your curriculum clone.
The block fails clearly if that learner input is absent.

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  $Helper = ''
  if (-not [string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) {
    $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  }
  if ([string]::IsNullOrWhiteSpace($Helper)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path; this is a missing paste, not a boundary stop' }
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper; this is a missing paste, not a boundary stop" }
  $LabRoot = (& node $Helper create | Out-String).Trim()
  "lab_root=$LabRoot"
  "module_02_start=ready"
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

Set `$env:LAB_ROOT` to the printed path in a separate command. The install block below guards it again. Before installing, inspect it with `git -C $env:LAB_ROOT status --short`, `git -C $env:LAB_ROOT branch --show-current` and `git -C $env:LAB_ROOT remote`. Require the same three untracked files shown above, `training/module-02` and empty remote output.

## Safety boundary

Keep the exact root, branch and empty remote intact. All mutations take place in the temporary attempt and its adjacent evidence directory. Leave production systems, business repositories, the course checkout and remote operations outside the exercise. Keep credentials, personal settings, environment dumps and customer information out of the evidence note.

The helper gives Directive, npm and the checkpoint hook a private home in the attempt's ignored `.lab-home/`. On Windows it also points the child process's user profile and AppData there. The installer can write agent integrations in a user profile. Always use the helper for launcher commands, including `version` and `upgrade-preview`, so this work stays in the lab. Your real `USER.md` and host skills are outside the helper's profile.

A missing helper path yields `Paste refusal:`. Missing or noncanonical attempt arguments can yield `Usage refusal:`. A missing launcher yields `Runtime refusal:`. A `Stop:` during a boundary check calls for preserving the path and reviewing that failure. A helper install can also stop on a package-manager error. Read the failed command and exit before choosing recovery.

## Starting checkpoint

Run the block for your shell with both inputs supplied. The first guard checks the temporary tree, branch, empty remote, fixture and npm configuration. The installer reads any already-staged paths and other trackable files into an allowlist before making one local commit.

**macOS/zsh or Linux/bash**

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" guard "$lab_root"
node "$helper" install "$lab_root"
local_bin="$lab_root/.lab-tools/node_modules/.bin"
test -x "$local_bin/directive"
test -x "$local_bin/deft"
node "$helper" version "$lab_root"
git -C "$lab_root" log -1 --format=%s
```

**Windows/PowerShell 7.4+**

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  & node $Helper guard $env:LAB_ROOT
  & node $Helper install $env:LAB_ROOT
  $LocalBin = Join-Path $env:LAB_ROOT '.lab-tools/node_modules/.bin'
  $Directive = Join-Path $LocalBin 'directive.cmd'
  $Deft = Join-Path $LocalBin 'deft.cmd'
  if (-not (Test-Path -LiteralPath $Directive -PathType Leaf)) { throw 'Attempt Directive launcher missing' }
  if (-not (Test-Path -LiteralPath $Deft -PathType Leaf)) { throw 'Attempt Deft launcher missing' }
  & node $Helper version $env:LAB_ROOT
  & git -C $env:LAB_ROOT log -1 --format=%s
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

Expected output includes `module_02_install=ready commit=<your commit>`, `launcher 0.132.7 · project pins 0.132.7 (installed (metadata verified))`, and the commit subject `checkpoint: initialize fictional Directive consumer`.

### What `install` runs for you

On Windows the helper runs the pinned launcher’s shim setup inside `.lab-tools` so Restricted PowerShell can select its `.cmd` launchers. Other npm lifecycle scripts stay disabled. The checkpoint runs the installed Git hook. Later, `diagnose` runs full doctor, including its separate live agent-hook probe.

1. Install the exact public launcher in the attempt's ignored `.lab-tools/` prefix. Before installing a runtime, `--version` reports `project pins (none)`.
2. Use the launcher's `install --target-version 0.132.7 --yes --root <attempt>`. This adds the exact runtime devDependency and lockfile, installs its package, and writes wiring and generation metadata.
3. Run `directive commands` against that installed runtime. The separate `toolchain:check --help` probe exits 2 with `unrecognized argument: --help`; its output is retained in `toolchain-help.txt` beside the attempt.
4. Check required tracked files and ignore rules, stage inspected paths from `trackable-files.txt`, then commit through the installed hook on `training/module-02`.

The helper uses the launcher and runtime published for 0.132.7. [Released launcher contract](https://github.com/deftai/directive/blob/54fa5f1f44626903d56c260b9a6a846e17949eab/content/docs/launcher.md) · [Pinned package identities](../references/SOURCE-BASELINE.md#directive-01327-learner-installation)

## Tasks

### Task 1 — Explain the command choice

In the parent `evidence.md`, write the observation, first command and expected evidence for four cases: a fresh unpinned project, a clone with a pin and missing dependencies, a matching install with broken wiring, and an intentional release upgrade. For unclear state, start with doctor. Include one example of a framework-maintainer command and name its repository.

Practice restore and repair on the healthy checkpoint. These are repeatability checks. You need not damage the working installation. Complete the same-pin upgrade preview without applying a version change.

**macOS/zsh or Linux/bash**

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" guard "$lab_root"
node "$helper" restore "$lab_root"
node "$helper" repair "$lab_root"
node "$helper" upgrade-preview "$lab_root"
git -C "$lab_root" status --porcelain --untracked-files=all
```

**Windows/PowerShell 7.4+**

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  & node $Helper guard $env:LAB_ROOT
  & node $Helper restore $env:LAB_ROOT
  & node $Helper repair $env:LAB_ROOT --record-6798
  & node $Helper upgrade-preview $env:LAB_ROOT
  & git -C $env:LAB_ROOT status --porcelain --untracked-files=all
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

`restore` uses `npm install` with the checkpointed manifest and lockfile. `repair` uses `directive install --repair` at that pin. The helper's `upgrade-preview` runs `directive upgrade --target-version 0.132.7 --dry-run` against the attempt, inside its private profile. Expect `module_02_restore=ready`, `module_02_repair=ready`, an already-current no-op preview and empty Git status. In a separately authorized older project, previewing a newer exact target can describe planned changes.

### Task 2 — Diagnose the initialized consumer

**macOS/zsh or Linux/bash**

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" diagnose "$lab_root"
parent="$(dirname "$lab_root")"
node "$DIRECTIVE_TRAINING_ROOT/scripts/assert-doctor-warning-set.mjs" "$parent/doctor-full.json"
cat "$parent/toolchain-consumer.txt"
```

**Windows/PowerShell 7.4+**

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  & node $Helper diagnose $env:LAB_ROOT --record-6798
  $Parent = Split-Path -Parent $env:LAB_ROOT
  $Report = Join-Path $Parent 'doctor-full.json'
  & node (Join-Path $env:DIRECTIVE_TRAINING_ROOT 'scripts/assert-doctor-warning-set.mjs') $Report --record-6798 $env:LAB_ROOT
  Get-Content -LiteralPath (Join-Path $Parent 'toolchain-consumer.txt')
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

Expect `doctor_exit=0 toolchain_exit=0`, a `doctor_report=` path and `All required tools available`. Open the saved `doctor-full.json` locally. The helper invoked `directive doctor --full --json --root <attempt>`.

Require `status` to be `completed`, `ok` to be true and `summary.errors` to be zero. Record `install_sync.version` (0.132.7), `install_sync.in_sync` (true), `install_sync.exit_code` (0) and the `ok` status of all nine surfaces: `pin`, `lockfile`, `installed`, `generation`, `wiring`, `readiness`, `hookCommandForm`, `skillPointers` and `schemaCurrency`. Also require `resolution.mode` to equal `proceed` and `resolution.action_required` to be false. A different engine selected on the host can still require recovery when every installation surface passes.

Require `user_md.found` to be false. The profile starts without a personal `USER.md` or OpenClaw installation. An OpenClaw check may be skipped because that application was not detected. Count the warning rows in `findings` and compare with `summary.warnings`. Record the check, meaning and suggested action for each one you see. The checker accepts only these advisories:

| Check | Accepted condition in this exercise |
| --- | --- |
| `lifecycle-occupancy` or `lifecycle-occupancy-next` | No scope has started. The status is `never_incepted` and `signal_only` is true. |
| `dependency` | The tool is `task`, status is `Taskfile-unavailable` and impact is `none`. The exercise calls the CLI directly. |

If no warnings appear, record zero. A found `USER.md` or an OpenClaw warning calls for investigation of the lab's profile boundary. Preserve the report and stop the exercise there. Leave your personal settings and host skills untouched. An unclassified warning, error or outstanding recovery stops the walkthrough. Keep the raw report private.

## Windows doctor exception (6798)

In Directive 0.132.7, the full doctor check named `agent-hooks-live-probe` can time out in Restricted Windows PowerShell 5.1. On 0.132.1 another Windows profile could select this attempt’s `.lab-tools\node_modules\.bin\deft-hook.cmd` and report `status=1` with the same path after `SRC|`. A timeout can also occur just after the shim was selected. Its detail then includes `status=null`, the Windows PowerShell executable, `ETIMEDOUT`, and the attempt-owned shim after `SRC|`. The timeout and status-1 results occurred on Windows Server 2022 and 2025. A Windows learner also reported the second signature. [Source ledger](../references/SOURCE-NOTES.md#december-1-windows-doctor-comparison) · [Directive #6798](https://github.com/deftai/directive/issues/6798)

The Windows blocks pass `--record-6798` to the course helper. For a matching signature the helper verifies every other doctor finding and installation surface, then independently invokes the attempt’s command in Restricted PowerShell and requires its documented usage exit 2. An unexpected path, exit or additional warning stops the exercise. Keep the original `doctor-full.json` in the lab parent. Record the release, Windows build, shell, checkpoint, hook check and the helper outcome in your evidence. Keep private paths out of shared notes.

Continue the anatomy, restore, repair, toolchain, acceptance and archive steps. If the known finding recurs, record `module_02_accept=WINDOWS_HOOK_UNVERIFIED`. The published doctor check remains open. With a healthy report the result is `module_02_accept=PASS`. Use the same published packages for the remaining labs.

### Task 3 — Classify the repository anatomy

Build a table with four columns: path, tracked/ignored/external, owner, and anatomy class. Inspect the outputs below. Include both ownership regions in `AGENTS.md`, project sources, generated files and the disposable `.lab-home/`. Describe the external personal `USER.md` conceptually. Do not open or copy its contents.

**macOS/zsh or Linux/bash**

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" guard "$lab_root"
git -C "$lab_root" ls-files --error-unmatch -- AGENTS.md Taskfile.yml .deft/GENERATION.json .deft/directive/data-schema.json .githooks/pre-commit .npmrc package.json package-lock.json xbrief/PROJECT-DEFINITION.xbrief.json
git -C "$lab_root" check-ignore -v -- .deft/directive/wiring-ready.0.132.7.json .lab-tools/node_modules/.bin/directive .lab-home/example .deft-cache/example .deft/ritual-state.json .npm-cache/example USER.md node_modules/example
git -C "$lab_root" config --get core.hooksPath
```

**Windows/PowerShell 7.4+**

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  & node $Helper guard $env:LAB_ROOT
  & git -C $env:LAB_ROOT ls-files --error-unmatch -- AGENTS.md Taskfile.yml .deft/GENERATION.json .deft/directive/data-schema.json .githooks/pre-commit .npmrc package.json package-lock.json xbrief/PROJECT-DEFINITION.xbrief.json
  & git -C $env:LAB_ROOT check-ignore -v -- .deft/directive/wiring-ready.0.132.7.json .lab-tools/node_modules/.bin/directive .lab-home/example .deft-cache/example .deft/ritual-state.json .npm-cache/example USER.md node_modules/example
  & git -C $env:LAB_ROOT config --get core.hooksPath
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

Expect every named tracked path, eight matching ignore-rule rows, and `.githooks`. Use `trackable-files.txt` for the complete inspected path set. Open the attempt's `.deft/GENERATION.json` and record `runtimeVersion`, `packageManager` and one `ownership` example. An ignore-rule match for `.deft-cache/example` describes where a future file would be ignored.

### Task 4 — Trace the provided recovery case

The fictional input is a guarded no-remote attempt, an installation exit of 1, and `E401` from `registry.northstar.invalid`. The lab itself uses public npm. No live failure or secret is needed. In `evidence.md`, record five fields:

1. **Preserve** the failed attempt identity, command, exit, error code and registry hostname.
2. **Diagnose** which package-manager or registry condition the observation suggests.
3. **Support boundary** identifies the approved way to confirm access without handling a credential.
4. **Next mutation** leaves the failed attempt intact and identifies the next guarded attempt.
5. **Retry gate** names the required version evidence, successful install and empty remote.

## Checkpoints

A fresh root passes `guard`. The install checkpoint has the expected subject and branch, the exact runtime pin and an empty remote. A successful diagnosis yields the saved JSON and toolchain evidence. Compare the four written outcomes with the [explained solution](../solutions/lab-02-disposable-initialization.md).

## Literal acceptance commands

**macOS/zsh or Linux/bash**

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" accept "$lab_root"
```

**Windows/PowerShell 7.4+**

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  & node $Helper accept $env:LAB_ROOT --record-6798
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

`module_02_accept=PASS` checks the private launcher, installed runtime, checkpointed package inputs, hooks path, doctor and toolchain, clean index and working tree, ignored launcher, expected branch and empty remote. The learner supplies the chooser, file classification and five-field recovery decision separately.

## Evidence bundle

Keep the versions and shell, attempt path, checkpoint SHA, version line, doctor and toolchain results, local archive path and your four written task answers. Record narrow observations in the parent `evidence.md`; the raw JSON may contain host-specific details. Keep personal settings, tokens and environment dumps private.

## Progressive hints

### Hint 1 — model

First ask whether you have a launcher, a project pin or both.
### Hint 2 — inspection

Read the pin in the attempt's manifest, the installed package name and the generation record. Examine the individual doctor surfaces.
### Hint 3 — partial route

A missing package tree calls for restore. A damaged hook with a healthy runtime calls for repair. Use your own doctor findings and version output when explaining the distinction.

## Expected failures and recovery

| Observation | Bounded response and retry |
| --- | --- |
| Paste or usage refusal | Re-supply the clone path or exact printed attempt root. Run the guard. |
| Runtime refusal or partial fresh install | Record the missing path, leave the failed attempt intact and install in a fresh guarded attempt. |
| Unexpected branch, link or remote | Stop mutations in that tree. Create a fresh parent after establishing a safe temporary location. |
| Git reports `LF will be replaced by CRLF` | With `core.autocrlf=true`, this may accompany a successful checkpoint. Check the install exit, checkpoint commit subject and clean Git status. |
| Doctor errors or synchronization failure | Retain the actual failed surface. Recheck the pin and choose restore or repair. |
| Registry authentication or connectivity error | Keep only status, hostname and error class. Use approved access to public npm. Preserve the failed attempt. |
| `ENOSPC` or “no space left on device” | This is an environment stop. Use the bounded archive-reclaim sequence below; `create`, `reset`, and Route A remain blocked until capacity returns. |

For the specific registry drill, the `recovery-npmrc` verb creates an empty temporary user config and queries the public registry through the guarded attempt. It returns the config path and registry URL. It does not test credentials.

**macOS/zsh or Linux/bash**

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" recovery-npmrc "$lab_root"
```

**Windows/PowerShell 7.4+**

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  & node $Helper recovery-npmrc $env:LAB_ROOT
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

### Disk-full recovery

The Module 2 reclaim class is one exact `3ci-directive-module-02-archive.<unique>` root containing `lab-parent`. From outside every live parent, run the read-only preview for your shell. It creates no archive directory and works with zero writable space.

```sh
set -eu
helper="${DIRECTIVE_TRAINING_ROOT:?}/labs/fixtures/02-disposable-initialization/init-lab.mjs"
test -f "$helper"
node "$helper" reclaim
```

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  & node $Helper reclaim
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

If the preview prints nothing, wait for an operator to free space. Otherwise, decide whether an older archive can be permanently deleted. Set `MODULE_02_OLDER_ARCHIVE` to that exact absolute path only if you intend to delete it.

```sh
set -eu
helper="${DIRECTIVE_TRAINING_ROOT:?}/labs/fixtures/02-disposable-initialization/init-lab.mjs"
test -f "$helper"
older_archive="${MODULE_02_OLDER_ARCHIVE:?Set to the exact older archive printed by reclaim}"
node "$helper" reclaim --confirm "$older_archive"
```

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  if ([string]::IsNullOrWhiteSpace($env:MODULE_02_OLDER_ARCHIVE)) { throw 'Select the exact older archive from the preview first' }
  & node $Helper reclaim --confirm $env:MODULE_02_OLDER_ARCHIVE
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

Apply revalidates immediately before deletion and accepts only an exact previewed older archive. It rejects a live attempt, the curriculum clone, a remote-bearing repository, a symlink or an identity mismatch. Reclaim deletes the confirmed archive and its contained cache only. The live failed parent's `.npm-cache` remains isolated and untouched.

If `create` stopped before printing a path, repeat the creation block only after free space returns. If you have a printed `LAB_ROOT`, preserve it with the same-volume `archive` rename and reset using the returned archive destination. Run the block for your shell and save the newly printed root.

```sh
set -eu
helper="${DIRECTIVE_TRAINING_ROOT:?}/labs/fixtures/02-disposable-initialization/init-lab.mjs"
test -f "$helper"
lab_root="${LAB_ROOT:?}"
archive_result="$(node "$helper" archive "$lab_root")"
failed_archive="${archive_result#archived=}"
test "$failed_archive" != "$archive_result"
next_root="$(node "$helper" reset "$failed_archive")"
node "$helper" guard "$next_root"
printf 'lab_root=%s\n' "$next_root"
```

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  if ([string]::IsNullOrWhiteSpace($env:DIRECTIVE_TRAINING_ROOT)) { throw 'Paste refusal: set DIRECTIVE_TRAINING_ROOT to the absolute curriculum clone path' }
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper" }
  if ([string]::IsNullOrWhiteSpace($env:LAB_ROOT)) { throw 'Supply the exact live attempt path printed by create' }
  $ArchiveResult = (& node $Helper archive $env:LAB_ROOT | Out-String).Trim()
  if (-not $ArchiveResult.StartsWith('archived=')) { throw 'Archive did not return a destination' }
  $ArchivedParent = $ArchiveResult.Substring('archived='.Length)
  $NextRoot = (& node $Helper reset $ArchivedParent | Out-String).Trim()
  & node $Helper guard $NextRoot
  "lab_root=$NextRoot"
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

Do not introduce a shared npm cache. Empty launcher directories contain no package payload, so removing them offers no meaningful recovery. [Temporary-volume recovery](README.md#disk-capacity-and-enospc-recovery)

## Reset to start

If a live command fails, this lab uses Route A, the fresh-directory reset. Task 4 satisfies the
required recovery outcome without forcing a live failure. Do not run `git reset --hard`,
`git clean`, or a recursive deletion.

1. Record the failed `LAB_ROOT`, command, exit, and relevant output.
2. Leave the failed attempt in place.
3. From the same guarded temporary parent, create the next attempt.
4. Export the newly printed root as `LAB_ROOT`.
5. Re-run `guard` before the first mutation.

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path; this is a missing paste, not a boundary stop" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper; this is a missing paste, not a boundary stop" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
next_root="$(node "$helper" reset "$lab_root")"
printf 'lab_root=%s\n' "$next_root"
node "$helper" guard "$next_root"
```

On Windows/PowerShell 7.4+:

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper; this is a missing paste, not a boundary stop" }
  $NextRoot = (& node $Helper reset $env:LAB_ROOT | Out-String).Trim()
  "lab_root=$NextRoot"
  & node $Helper guard $NextRoot
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

Then repeat the lab from the starting checkpoint against the new root. The failed attempt
remains available for comparison, and `archive` verifies every attempt in the parent.

## Cleanup

Cleanup is recoverable: move the exact lab parent into a new operating-system temporary
archive. Do not delete it. This lab starts no process, container, listener, or remote service.
Nothing has to be restored in your shell, because no block ever changed your `PATH` or your
npm user configuration.
Each PowerShell block restores the two error-action preferences it sets in its own
`finally`, so an interactive session is left exactly as it was found.

### macOS or Linux

```sh
set -eu
helper=""
if test -n "${DIRECTIVE_TRAINING_ROOT:-}"; then
  helper="$DIRECTIVE_TRAINING_ROOT/labs/fixtures/02-disposable-initialization/init-lab.mjs"
fi
test -n "$helper" || { echo "Paste refusal: DIRECTIVE_TRAINING_ROOT must be set to the absolute curriculum clone path; this is a missing paste, not a boundary stop" >&2; exit 2; }
test -f "$helper" || { echo "Paste refusal: no helper file at $helper; this is a missing paste, not a boundary stop" >&2; exit 2; }
lab_root="${LAB_ROOT:-}"
node "$helper" archive "$lab_root"
```

### Windows PowerShell 7.4+

```powershell
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4 or newer is required' }
$Module02OriginalErrorActionPreference = $ErrorActionPreference
$Module02OriginalNativePreference = $PSNativeCommandUseErrorActionPreference
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
try {
  $Helper = Join-Path $env:DIRECTIVE_TRAINING_ROOT 'labs/fixtures/02-disposable-initialization/init-lab.mjs'
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { throw "Paste refusal: no helper file at $Helper; this is a missing paste, not a boundary stop" }
  & node $Helper archive $env:LAB_ROOT
} finally {
  $ErrorActionPreference = $Module02OriginalErrorActionPreference
  $PSNativeCommandUseErrorActionPreference = $Module02OriginalNativePreference
}
```

`archive` refuses to run while your shell is inside the attempt parent, then moves the parent,
confirms the archived evidence note, and verifies that every archived `attempt-*` repository
still has its own Git root and no remote.

Expected cleanup state: the original lab parent path no longer exists because it was moved;
the printed archive path exists; each attempted repository has no remote; and this training
repository and all business repositories are unchanged. Retain or remove the
archive later only through your normal local-data policy.

## Explained solution

After 15 minutes or a first attempt, compare the [Lab 2 solution](../solutions/lab-02-disposable-initialization.md) with your observations.

## Done statement

Record your own release, OS/shell, checkpoint and `module_02_accept=PASS` or `module_02_accept=WINDOWS_HOOK_UNVERIFIED`, explain O2.1–O2.4 from the written evidence, and name the recoverable archive. [Module 2](../curriculum/modules/02-installation-and-anatomy.md) · [Source ledger](../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327)
