<!-- deft:cold-start-bootstrap v1 (#2273) -->
> ## Maintainer setup for the training repository
>
> **Learners:** skip this block. Each executable lab uses a project-local runtime in a disposable repository. Follow the lab's own install instructions.
>
> 1. To maintain this clone, install the launcher with `npm i -g @deftai/directive@0.131.5 --registry=https://registry.npmjs.org`. Run `directive --version` from the repository root.
> 2. Restore the checkout's dependencies with `npm ci --registry=https://registry.npmjs.org`. The lockfile selects the authoring runtime. Run `directive doctor` to inspect it.
> 3. For damaged wiring at the installed pin, run `directive install --repair`. To deliberately change the project version or migrate its data, use `directive upgrade`. For registry availability problems, see the [corporate or mirrored npm registry recovery](https://github.com/deftai/directive/blob/master/content/UPGRADING.md#corporate-or-mirrored-npm-registry).
<!-- /deft:cold-start-bootstrap v1 -->

# directive-training

Self-directed Directive training for 3Ci engineers, authored in the public
`deftai/directive-training` repository.

This repository is the authored source for the course. It is also a Directive
consumer project, but it is not the Directive framework source repository.
Future wiki, Confluence, or SharePoint pages will be governed projections of
this Markdown; they will not replace it as the source of truth.

## Start here

1. Confirm the prerequisites in the [course map](curriculum/README.md).
2. Before you open a coding-agent host on this clone, read [Safety boundary](#safety-boundary)
   and [Resume or recover](#resume-or-recover).
3. This repository uses `@deftai/directive-runtime@0.131.5` for authoring.
   All six executable labs use the <!-- directive-training:teaching-baseline -->0.132.7<!-- /directive-training:teaching-baseline --> public launcher and project runtime. All scopes use xBRIEF 0.8.
4. Complete [Module 1: What Directive Is](curriculum/modules/01-what-directive-is.md),
   [Module 2: Installation and Project Anatomy](curriculum/modules/02-installation-and-anatomy.md),
   [Module 3: Authority and Context](curriculum/modules/03-authority-and-context.md),
   [Module 4: xBRIEF as Durable State](curriculum/modules/04-xbrief-as-durable-state.md),
   [Module 5: Sources versus Projections](curriculum/modules/05-sources-versus-projections.md),
   [Module 6: Creating Well-Shaped Work](curriculum/modules/06-creating-well-shaped-work.md),
   [Module 7: Scope Lifecycle and Implementation Authorization](curriculum/modules/07-scope-lifecycle.md),
   [Module 8: Session Start and Authorized Work Selection](curriculum/modules/08-session-and-work-selection.md),
   [Module 9: Design-Critique Arcs and Verified Synthesis](curriculum/modules/09-design-critique-arcs.md),
   [Module 10: The Implementation Golden Path](curriculum/modules/10-implementation-golden-path.md),
   [Module 11: Testing, Gates, and Evidence](curriculum/modules/11-testing-gates-and-evidence.md),
   and [Module 12: PR, Review, and Actual Completion](curriculum/modules/12-review-and-completion.md)
   in order.
5. Complete the [two-hour end-to-end capstone](curriculum/capstone-end-to-end.md).
6. Run command work only in the specified disposable no-remote lab:
   [Lab 2](labs/02-disposable-initialization.md) or
   [Lab 5](labs/05-projection-drift-recovery.md), or
   [Lab 7](labs/07-scope-lifecycle.md), or
   [Lab 10](labs/10-implementation-golden-path.md),
   [Lab 11](labs/11-testing-gates-and-evidence.md), or the
   [capstone lab](labs/capstone-end-to-end.md).
7. Use the [glossary](references/GLOSSARY.md) and
   [quick reference](references/QUICK-REFERENCE.md) when a term or boundary is
   unclear.
8. Use the [assessment policy](assessments/README.md) to evaluate practical
   evidence and the [solution policy](solutions/README.md) to compare and retry
   after a suggested first attempt.

The detailed [source baseline](references/SOURCE-BASELINE.md) is optional audit
evidence for maintainers and curious learners. It includes legacy and advanced
drift notes that are intentionally outside the beginner sequence.

Modules 1–12 and the capstone are available. The course remains an internal alpha pending representative learner pilots. The **0.132.7 Lab 2 helper** passed the install and recovery walkthrough on hosted macOS and Ubuntu Linux. On Windows, full doctor timed out in Restricted PowerShell. The helper independently verified the private hook and recorded `WINDOWS_HOOK_UNVERIFIED`. See the [Lab 2 Windows instructions](labs/02-disposable-initialization.md#windows-doctor-exception-6798). Independent learner walkthroughs are pending. [Lab 2 verification record](references/SOURCE-NOTES.md#lab-2-installation-verification-for-01327)

Platform results and historical runs are recorded separately in the [source baseline](references/SOURCE-BASELINE.md). Modules 4, 6, 8, 9, and 12 are command-free.

## Safety boundary

Do not run learner exercises in this repository or in a 3Ci
business or client repository. When a module asks you to change files,
create the disposable repository described in [the lab model](labs/README.md).
Use only its fictional project and mock data. Never add credentials, client
information, production logs, or confidential issue content.

Reading the course does not authorize a push, pull request,
merge, deployment, release, or publication. Follow the explicit authorization
and policy for the repository where work is performed.

**Opening your agent in the course clone.** This clone is a governed
Directive consumer. Opening a coding-agent host at the clone root loads
its tracked hooks. Those hooks can deny writes, including notes outside
this tree. Read the course in a browser or a plain editor. For labs, open
the coding-agent host on `LAB_ROOT`; `DIRECTIVE_TRAINING_ROOT` is the
helper path only. The product-signal consent prompt is optional partner
signal, not a course step, and you may skip it.

## Resume or recover

Return to the course map, find the last checkpoint for which you retained the
listed evidence, and continue with the next checkpoint. Do not commit learner
notes, caches, session state, or lab state to this training repository.

If you get stuck, work through the module's recovery section, then its hints in
order, and finally its explained solution. If the written paths disagree or do
not recover the exercise, record the page, command, sanitized output, operating
system, shell, and Directive version in this repository's issue tracker.
That is a curriculum defect; completion must not depend on undocumented help.

If a clone-hook deny appears while this clone is the agent workspace,
leave the deny in place. Treat it as maintainer governance of this
consumer, not a course step. Keep using paper or a personal untracked
note. For labs, open the coding-agent host on `LAB_ROOT`; export
`DIRECTIVE_TRAINING_ROOT` only as the helper path.

Do not recover this clone with
`deft verify:hooks-installed --scope=agent --repair`, `deft update`,
`directive init`, `deft policy:disable-host-hooks`, `deft session:ready`,
or occupancy mint. Pin versus engine skew is expected when the global CLI
and the teaching pin differ; it is not a learner repair target.

## Maintainers

Project identity and work lifecycle are authoritative in `xbrief/`. Curriculum
claims are version-bound and maintained under
[the curriculum maintenance contract](maintainers/CURRICULUM-MAINTENANCE.md).
Do not edit generated publishing copies as though they were authored sources.

## License

This project is available under the [MIT License](LICENSE).
