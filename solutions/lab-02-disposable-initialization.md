# Explained solution — Lab 2: Initialize a Disposable Directive Consumer

## Solution record

| Field | Value |
| --- | --- |
| Stable ID | `solution-lab-02-disposable-initialization` |
| Solves | [Lab 2 — Initialize a Disposable Directive Consumer](../labs/02-disposable-initialization.md) |
| Outcomes covered | O2.1, O2.2, O2.3, O2.4 |
| Last verified | 2026-11-30 |
| Directive baseline | `@deftai/directive@0.132.7` launcher and `@deftai/directive-runtime@0.132.7` project pin |
| Status | The walkthrough and recovery suite passed on hosted macOS/zsh and Ubuntu Linux/bash. Windows completed restore, repair, toolchain and archive with the full-doctor exception [#6798](https://github.com/deftai/directive/issues/6798). Independent learner walkthroughs are pending. [Evidence ledger](../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327) |

On Windows, record `WINDOWS_HOOK_UNVERIFIED` only when the helper recognizes the 0.132.1 Restricted PowerShell signature and independently resolves and invokes the private hook. Preserve the original doctor JSON and finish the remaining checkpoints. [Lab 2 Windows evidence instructions](../labs/02-disposable-initialization.md#windows-doctor-exception-6798)

## Before you use this solution

Try the lab for 15 minutes, using its three hints if needed. Keep your printed attempt root, evidence note and outputs for comparison. The example uses a fictional project and a private tools prefix in an OS-temporary repository.

## Result summary

In the worked macOS attempt, `create` printed an absolute path. The helper verified branch `training/module-02` and an empty remote, installed the exact runtime, and made a local checkpoint. The release's doctor reported synchronized installation surfaces. The consumer toolchain passed, the upgrade preview found the target already current, and `accept` printed `module_02_accept=PASS`.

The unpinned starting manifest was part of the exercise. The **launcher** created the runtime devDependency and lockfile during install. Its two-stage version check showed when the project became usable:

```text
launcher 0.132.7 · project pins (none)
launcher 0.132.7 · project pins 0.132.7 (installed (metadata verified))
```

## Outcome map

| Outcome | What a demonstrated answer contains |
| --- | --- |
| O2.1 | A command for each starting condition, the observation that selects it, the expected result, and a maintainer-only example |
| O2.2 | The printed root, empty remote, feature branch, attempt-owned launcher, installed pin and checkpoint commit |
| O2.3 | Every named file classified by both Git relation and ownership, including two owners in `AGENTS.md` |
| O2.4 | A structured doctor finding or observed zero warnings, a consumer toolchain result, a five-field decision and recoverable archive |

## Reasoning

| Observation | Command choice | Reason and result |
| --- | --- | --- |
| No project pin yet | `directive install --target-version 0.132.7` | Fresh install writes an exact runtime pin, installs the package and creates wiring. The private launcher already exists in the lab. |
| Manifest and lockfile present, dependency tree missing | Lab helper `restore` uses `npm install` | Restore from the checkpointed inputs. Installed and locked runtime versions must agree. |
| Runtime pinned and installed, hook or skill pointer damaged | Lab helper `repair` uses `directive install --repair` | Reconcile managed wiring at the current pin. Verify doctor and unchanged package inputs. |
| Owner intends to update runtime or migrate data | Preview `directive upgrade --target-version 0.132.7 --dry-run` | Inspect the release target and migration plan first. A current installation reports a no-op. |
| Unsure which part failed | `directive doctor --full --json` scoped to the attempt | Compare package state, wiring and schema checks before choosing recovery. |

In a normal consumer, the global launcher hands commands to the runtime pinned by that project. The lab substitutes a private, pinned launcher so multiple learners can work without changing a machine-wide CLI. A Directive maintainer building the framework from its source checkout may use `task materialize:runtime`; a learner installing a published release uses the consumer launcher.

## Worked approach

### Step 1 — Establish the checkpoint

The helper verifies the printed root and uses a private npm configuration. Its ignored `.lab-home/` supplies the home for Directive, npm and the checkpoint hook, including the Windows user profile and AppData. Real personal instructions and host skills are outside the exercise. The helper's `version` and `upgrade-preview` verbs use that same profile.

Running `directive --version` through the attempt launcher worked with no project pin. It obtained the runtime with `install --target-version 0.132.7 --yes --root <attempt>`. The lab's `.lab-tools/node_modules/.bin/directive` and `deft` are the executable shims on Unix. Windows uses `directive.cmd` and `deft.cmd` there.

After installation, `directive commands` listed the runtime commands. The registered `toolchain:check` rejected the `--help` argument with exit 2. Its supported consumer invocation passed. The local checkpoint was titled `checkpoint: initialize fictional Directive consumer`. Its SHA must come from your own run.

### Step 2 — Check recovery choices

The worked install used public npm for the launcher and project runtime. `restore` confirmed the original checkpoint inputs and restored dependencies against the lockfile. `repair` checked the installed graph and reconciled wiring. The helper printed `module_02_restore=ready` and `module_02_repair=ready`.

With the explicit attempt-owned launcher and the correct root, the preview produced:

```text
directive upgrade: already current (@deftai/directive-runtime@0.132.7; wiring + data current). No-op.
```

A separately tested preview from 0.132.0 to 0.132.7 reported `[dry-run] no changes made.`. Use the no-op as the expected result for this fresh 0.132.7 attempt. [Release evidence](../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327)

### Step 3 — Read the diagnostic evidence

`diagnose` printed `doctor_exit=0 toolchain_exit=0` and the path to `doctor-full.json` beside the attempt. That file is the output of `directive doctor --full --json --root <attempt>`. In a passing report:

- `status` is `completed`, `ok` is true, `summary.errors` is 0, and `summary.warnings` equals the number of warning rows in `findings`.
- `resolution.mode` is `proceed` and `resolution.action_required` is false. If doctor chooses another resolution, investigate before accepting the install, even when the nine surfaces below pass.
- `user_md.found` is false. A detected personal file or an OpenClaw warning is a reason to investigate the exercise profile before continuing.
- `install_sync.version` is `0.132.7`, `in_sync` is true, and `exit_code` is 0.
- Each of `pin`, `lockfile`, `installed`, `generation`, `wiring`, `readiness`, `hookCommandForm`, `skillPointers` and `schemaCurrency` has `ok: true` under `install_sync.surfaces`.

The isolated macOS replay produced two warning rows, `lifecycle-occupancy` and `lifecycle-occupancy-next`. Both had status `never_incepted` and `signal_only` true because the fixture has no active scope. Doctor found no personal file and skipped the OpenClaw checks. A machine missing the optional Task runner may also report the accepted `dependency` finding for tool `task`, status `Taskfile-unavailable`, impact `none`.

Before profile isolation, a 2026-11-30 macOS replay recorded `openclaw-skill-pins` as `missing`, and another early run recorded `openclaw-soft-agents-rebind` as `incomplete`. Those historical warnings now fail the exercise. The current report describes only the disposable profile and supplies no evidence about your own personal settings or installed host skills. [Run evidence](../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327)

Grade only the warnings observed, including zero, and record each check's meaning and any suggested action. A new warning, a failed required surface or an outstanding recovery prevents acceptance. The separate `toolchain-consumer.txt` ends with `All required tools available`. Record the versions from your own run.

### Step 4 — Classify the anatomy

| Path | Git relation | Owner | Anatomy class |
| --- | --- | --- | --- |
| `xbrief/PROJECT-DEFINITION.xbrief.json` | Tracked | Project | Durable project definition, xBRIEF schema 0.8 |
| `package.json`, `package-lock.json` | Tracked | Project and npm | Dependency declaration and resolved graph |
| `.npmrc` | Tracked in the fixture | Lab author | Public-registry configuration without credentials |
| `AGENTS.md` project header | Tracked | Project | Repository-specific instructions |
| `AGENTS.md` marked section | Tracked | Directive | Generated framework instructions |
| `Taskfile.yml`, `.githooks/pre-commit` | Tracked | Directive wiring | Task integration and local hook entry |
| `.deft/GENERATION.json` | Tracked | Directive installer | Generation metadata, including `runtimeVersion`, `packageManager` and `ownership` |
| `.deft/directive/data-schema.json` | Tracked | Directive | Project data-schema record |
| `.deft/directive/wiring-ready.0.132.7.json`, `.deft/ritual-state.json`, `.deft-cache/` | Ignored | Directive | Local readiness, session and cache state |
| `node_modules/@deftai/directive-runtime/` | Ignored | Package manager | Runtime installed from the project pin and lockfile |
| `.lab-tools/`, `.npm-cache/` | Ignored | Disposable helper and npm | Private launcher and local package cache |
| `.lab-home/` | Ignored | Disposable helper | Child processes' private home and profile settings. Moves with the archived attempt. |
| Personal `USER.md` | External. The repo-root probe is ignored. | Individual user | Outside the lab profile. Keep contents and host path private. |

The checkpoint's `trackable-files.txt` supplies the actual path list. `git check-ignore -v` identifies the ignore source even when a probe file is absent. The generation ownership array records which files or file regions the installer manages.

### Step 5 — Work the provided registry case

| Field | Worked decision for the supplied fictional observation |
| --- | --- |
| Preserve | Keep the failed absolute attempt path, command, exit 1, `E401`, and the registry hostname `registry.northstar.invalid`. |
| Diagnose | A registry rejected authentication or configuration. Check which npm route the child selected. |
| Support boundary | Confirm approved access to the public registry. Use no tokens, credential files or global npm configuration changes in the exercise. |
| Next mutation | Leave the failed attempt in place. If its identity is valid and disk capacity is available, reset to a new unique root. Guard it before the fresh install. |
| Retry gate | Require the private launcher, exact locked and installed 0.132.7 runtime, install exit 0, expected branch and empty remote. |

This is a provided case. When your real install succeeds, record the case as a written decision without inventing a failed run.

## Acceptance evidence

Use the lab's `accept` block after diagnosis. Expect `module_02_accept=PASS`. Confirm your evidence note also contains the reason for each command choice, both ownership regions in `AGENTS.md`, the five recovery fields and the archive destination. A helper pass alone scores the executable portion.

## Compare with your attempt

Compare the two pins, branch, checkpoint subject, synchronized doctor results, consumer toolchain, clean Git state, actual advisory rows and empty remote. Record the paths, commit SHA, tool versions and disposable-profile findings from your own attempt. If a required surface failed, preserve the output and select one recovery from the chooser.

## Valid alternatives

Equivalent tables or explanatory prose may earn written credit when they record the same decisions and evidence. Use the exact release and the public registry for executable results. Keep a containerized Linux helper run, a native Windows run and an independent learner walkthrough as separate evidence claims.

## Expected failures and recovery

| Symptom | What to do |
| --- | --- |
| Missing learner input | Re-supply the absolute clone or printed attempt root and run the guard. |
| Missing private launcher, wrong pin or partial install | Preserve the attempt. Retry through a fresh guarded install. A version printed from elsewhere gives no evidence for that attempt. |
| Unexpected remote, branch or path | Stop using the suspect directory. Start a distinct guarded parent. |
| Git reports `LF will be replaced by CRLF` under `core.autocrlf=true` | Check the install exit, the checkpoint commit subject and clean status. The conversion warning can accompany a successful install. |
| Correct runtime, damaged wiring | Use the guarded repair route and inspect a new doctor report. |
| `ENOSPC` / no space left on device | Stop allocation. Follow the lab's read-only reclaim preview, confirm only an older archive you intend to retire, archive the failed live parent after capacity returns, then reset. An empty preview calls for approved additional space. |

## Misconceptions exposed by this exercise

A launcher version can be available before any project runtime is installed. Restore, repair and upgrade each answer a different observation. Doctor can report optional integration advisories on a synchronized installation. Git can track both project sources and generated integration. The project's installed runtime and the lab's private launcher have different package names and locations.

## Retry plan

Retry the unmet outcome on a guarded root. Re-read the command failure, use the matching recovery, collect replacement evidence and rerun acceptance. If reading this answer was your first action, complete a new attempt to demonstrate the skills.

## Reset and cleanup

A successful `reset` leaves the old attempt in place and prints the full path of a new one. Use that new path for subsequent blocks. From outside the live parent, `archive` verifies the attempts, moves the parent and prints `archived=<destination>`. Confirm the saved evidence and the empty remotes there. Reserve `reclaim --confirm` for the lab's separate, explicit older-archive retirement procedure. [Exact reset and archive blocks](../labs/02-disposable-initialization.md#reset-to-start)

## Sources

- The public packages and release source define launcher resolution and recovery. [Launcher package](https://www.npmjs.com/package/@deftai/directive/v/0.132.7) · [Runtime package](https://www.npmjs.com/package/@deftai/directive-runtime/v/0.132.7) · [0.132.7 launcher contract](https://github.com/deftai/directive/blob/54fa5f1f44626903d56c260b9a6a846e17949eab/content/docs/launcher.md)
- The training repository supplies the guarded helper and the platform-specific record. [Lab 2 helper](../labs/fixtures/02-disposable-initialization/init-lab.mjs) · [Verification ledger](../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327)

## Continue

[Return to Module 2](../curriculum/modules/02-installation-and-anatomy.md) · [Continue to Module 3](../curriculum/modules/03-authority-and-context.md) · [Course map](../curriculum/README.md)
