# Module 2 — Installation and Project Anatomy

Install Directive in a disposable repository and use Git and the launcher to explain what the installation created.

## Module record

| Field | Value |
| --- | --- |
| Stable ID | `module-02-installation-and-anatomy` |
| Status | Learner-ready draft, independent walkthrough pending |
| Last verified | 2026-12-04 |
| Directive baseline | Launcher `@deftai/directive@0.132.7` and project `@deftai/directive-runtime@0.132.7` |
| Platform status | The walkthrough and recovery suite passed on hosted macOS/zsh and Ubuntu Linux/bash. Windows completed restore, repair, toolchain and archive with the full-doctor exception [#6798](https://github.com/deftai/directive/issues/6798). Independent learner walkthroughs are pending. [Platform evidence](../../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327) |
| Estimated duration | 60 minutes including Lab 2 |
| Prerequisites | [Module 1](01-what-directive-is.md), basic Git, Node.js 22 or 24, npm, Git and GitHub CLI |

On Windows, record `WINDOWS_HOOK_UNVERIFIED` only when the helper recognizes the 0.132.7 Restricted PowerShell signature and independently resolves and invokes the private hook. Preserve the original doctor JSON and finish the remaining checkpoints. [Lab 2 Windows evidence instructions](../../labs/02-disposable-initialization.md#windows-doctor-exception-6798)

## Learning outcomes

- **O2.1 — Choose the command and boundary.** Use observed state to choose fresh installation, dependency restore, wiring repair, diagnostics or an intentional upgrade. Identify a maintainer-only operation.
- **O2.2 — Initialize a consumer safely.** Prove which launcher ran, which runtime the project pinned, and whether the install produced a local checkpoint on the expected branch.
- **O2.3 — Classify the anatomy.** Identify who owns each file, whether Git tracks it and how to recover it.
- **O2.4 — Diagnose and recover.** Read a doctor report and consumer toolchain result. Preserve the attempt and select a bounded recovery for a supplied failure.

## Starting-state check

Run `node --version`, `npm --version`, `git --version` and `gh --version`. Record the versions. Use Node.js 22 or 24 for the exercise. The release documents those as tested lines and allows Node 20 on a best-effort basis. A missing prerequisite calls for your organization's approved installation path. [Released prerequisites](https://github.com/deftai/directive/blob/54fa5f1f44626903d56c260b9a6a846e17949eab/content/docs/getting-started.md#prerequisites)

Before writing files, identify the printed OS-temporary repository path, the branch `training/module-02`, and an empty `git remote` result. Lab 2 creates that repository. The course clone only supplies the helper. Keep all exercise changes outside the course clone and business repositories.

## Why this matters

A working `directive` command can report its own version before a project has installed a runtime. The next question is which runtime the project declares and whether its dependencies, wiring and data agree. Choosing a recovery from those observations preserves the project's intended version.

## Terminology

| Term | What to inspect |
| --- | --- |
| Launcher | The `@deftai/directive` package supplies `directive` and `deft`. A consumer normally obtains it globally. Lab 2 places its copy in a private tools prefix inside the disposable attempt. |
| Lab profile | The helper gives Directive, npm and the checkpoint hook an ignored `.lab-home/` inside the attempt, including private Windows profile and AppData paths. Your personal `USER.md` and installed agent skills stay outside the exercise. |
| Project pin | `package.json` declares an exact `@deftai/directive-runtime` version. The lockfile records the installed dependency graph. |
| Runtime | The installed package under `node_modules/@deftai/directive-runtime/` contains the commands, framework documents and skills for this project. |
| Wiring | Managed instructions, hooks and skill pointers connect the repository to its runtime. |
| Generation record | `.deft/GENERATION.json` records the runtime version, package manager and managed ownership entries. |

## Mental model

### Command chooser

| Observed condition | First action | Check afterward |
| --- | --- | --- |
| A fresh project has a launcher and no runtime pin | Run `directive install --target-version 0.132.7`. The lab helper supplies the exact root and confirms installation. | Manifest, lockfile, installed package and generation record name 0.132.7. |
| A clone has an exact pin and lockfile, but dependencies are missing | Restore dependencies with the project's package manager. The lab's `restore` runs `npm install` against the checkpointed inputs. | The launcher locates the installed pin and the intended version remains in the lockfile. |
| The runtime is installed at the correct pin, but managed wiring is damaged | Use `directive install --repair`. | Doctor reports healthy wiring, hooks and skill pointers at the existing pin. |
| The project owner intends to change the release or migrate data | Preview `directive upgrade --target-version 0.132.7 --dry-run` against the selected project. Inspect the proposed work before any authorized upgrade. | At this lab's already-current checkpoint, the preview reports a no-op and Git remains clean. |
| State is unclear | Inspect the pin, then run `directive doctor --full --json`. | Read the reported resolution and failing installation surface before choosing a recovery. |

### Anatomy is about ownership

The project team owns its project definition and the descriptive header in `AGENTS.md`. Directive generates the marked instructions in the same tracked file. Use `git ls-files` for tracking, `git check-ignore -v -- <path>` for ignore rules, and the generation record for managed ownership. A matching ignore rule can apply to a directory that has not been created.

## Guided explanation

1. **Identify the launcher.** The attempt uses `.lab-tools/node_modules/.bin/directive` and `deft` (Windows uses the `.cmd` shims). Before install, the version line includes `launcher 0.132.7 · project pins (none)`. After install, the helper's `version` verb checks the selected launcher inside the lab profile. Use `upgrade-preview` for the same isolation during an upgrade dry run.
2. **Install the runtime.** The helper installs through the launcher, then inspects the manifest, lockfile and installed package. A second version check ends with `project pins 0.132.7 (installed (metadata verified))`. Now `directive commands` can list product commands.
3. **Check documented help.** Top-level help and the launcher help for `install`, `upgrade` and `doctor` work before the runtime is installed. On this release, `toolchain:check --help` reaches the runtime and exits 2 with `unrecognized argument: --help`. The registered consumer check itself runs successfully with `toolchain:check --consumer --project-root .`.
4. **Read health in context.** Check all nine installation surfaces and the overall resolution in the saved doctor JSON. To proceed, require `resolution.mode` to be `proceed`, `resolution.action_required` to be false and `user_md.found` to be false. The only accepted warnings concern the unstarted scope or a missing optional Task runner. A personal file or an OpenClaw warning warrants inspection of the disposable profile. Doctor cannot establish which preferences or host skills you use outside the lab. Git status and remote inspection establish the repository boundary.
5. **Choose the right repository.** A consumer runs `directive install`, `directive doctor` and runtime commands in its own project. The Directive source repository has contributor build tasks such as `task materialize:runtime`. Leave those tasks in the framework source tree. [Released consumer and maintainer routes](https://github.com/deftai/directive/blob/54fa5f1f44626903d56c260b9a6a846e17949eab/content/docs/getting-started.md)

Full doctor exercises the wired or pinned hook and can report a shadowing executable on PATH. A managed host hook uses the stable filename `deft-hook.mjs`. The installer records its digest in `.deft/GENERATION.json`. The Pi adapter also installs `.pi/extensions/deft-directive.js`.

## Walkthrough

In [Lab 2](../../labs/02-disposable-initialization.md), create Northstar Route Checker, guard the printed path, install the release and inspect the checkpoint. Read the doctor and toolchain outputs. Classify files from the committed list and the matched ignore rules. Finish with the executable acceptance check and an archive of the exact parent.

## Exercise

Before opening the solution, allow 15 minutes to attempt the four lab tasks. Write a command decision for each starting condition, produce your own local version and health evidence, classify the resulting files, and work the supplied registry failure as a paper exercise. Keep your note beside the attempt. Use only fictional data.

## Completion evidence

| Outcome | Evidence |
| --- | --- |
| O2.1 | Chooser with observed conditions, proposed actions, expected proof and one consumer/maintainer distinction |
| O2.2 | Absolute attempt root, baseline, checkpoint commit, named launcher, both versions, branch and empty remote |
| O2.3 | Four-column file table with separate rows for the two ownership regions in `AGENTS.md` |
| O2.4 | Doctor and consumer toolchain results, real advisory classifications, five-field recovery decision and archive destination |

## Progressive hints

1. Which part of the version line can appear with no project pin?
2. Compare the project manifest and lockfile with `runtimeVersion` in the generation record. Which files does `git ls-files` report?
3. Read the failed surface in doctor before choosing restore or repair. Compare your answer with the [solution](../../solutions/lab-02-disposable-initialization.md) after the first attempt.

## Expected failures and recovery

| Observation | Recovery and retry evidence |
| --- | --- |
| Missing or relative attempt path | Supply the one absolute path printed by `create`, then run `guard` again. |
| Launcher runs but a fresh clone lacks dependencies | Restore the project's locked dependencies. Verify the installed version. |
| Installed version matches, wiring is unhealthy | Repair at the same pin and read a fresh doctor report. |
| Unexpected branch, remote, changed pin or unsafe path | Preserve that directory. Start a new guarded attempt. |
| Disk full | Use the lab's read-only archive preview and exact-target recovery before another allocation. |

## Common misconceptions

- The two numbers in the version report answer different questions. One identifies the launcher and one identifies this project's runtime.
- A green installation check demonstrates working setup. Implementing a story requires its own authorization and readiness evidence.
- A clean working tree can contain tracked generated files. An ignored runtime package is reproducible from the pin and lockfile.
- A synchronized installation can still require action, for example if doctor detects a different launcher engine. A new warning or an actionable resolution requires investigation before accepting the lab.

## Self-assessment

1. **O2.1** What action fits a fresh clone with a lockfile and a missing dependency tree? What fits healthy packages with damaged hooks?
2. **O2.2** Which two version observations distinguish a launcher alone from a usable project?
3. **O2.3** Name one tracked source, one tracked piece of wiring, one ignored runtime path and the external owner of personal preferences.
4. **O2.4** Which doctor fields and Git observations would justify continuing after an advisory?
5. **O2.1** Where would a maintainer run a framework source-build task? What does the learner run instead?

Mark an outcome demonstrated when your answer cites the associated evidence. Retry any outcome whose answer relies on an assumption.

## Explained solution

After your first attempt, compare the [worked Lab 2 evidence](../../solutions/lab-02-disposable-initialization.md) with your own note.

## Navigation

[Previous module](01-what-directive-is.md) · [Course map](../README.md) · [Lab 2](../../labs/02-disposable-initialization.md) · [Next module](03-authority-and-context.md)

## Official sources

The exact 0.132.7 launcher, installation recovery and consumer prerequisites are documented in the source at release commit `54fa5f1f44626903d56c260b9a6a846e17949eab`. [Launcher](https://github.com/deftai/directive/blob/54fa5f1f44626903d56c260b9a6a846e17949eab/content/docs/launcher.md) · [Recovery](https://github.com/deftai/directive/blob/54fa5f1f44626903d56c260b9a6a846e17949eab/content/docs/known-limitations.md) · [Course evidence ledger](../../references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327)
