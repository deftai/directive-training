# Explained solution — Lab 11: Testing, Gates, and Evidence

## Solution record

| Field | Value |
| --- | --- |
| Source | [Lab 11 — Testing, Gates, and Evidence](../labs/11-testing-gates-and-evidence.md) |
| Stable ID | `solution-lab-11-testing-gates-and-evidence` |
| Status | Available |
| Platform evidence | Published shell walkthroughs remain candidates. See the [platform ledger](../references/SOURCE-NOTES.md) for the Windows full-doctor exception. |
| Directive baseline | Attempt-local launcher `@deftai/directive@0.132.1` and locked project `@deftai/directive-runtime@0.132.1`. [Source baseline](../references/SOURCE-BASELINE.md) |

## Before you use this solution

Preserve your attempt's error and the matching evidence file. Spend about 35 minutes on the lab before comparing. If you opened this earlier, use it to identify the smallest missed outcome, then retry from a fresh guarded root.

Keep every command inside the supplied disposable local workflow. Do not adapt this solution to a business repository or add a remote.

## Result summary

The worked attempt added one average test, observed its intended failure, implemented average, refactored the source while the test stayed frozen, and passed literal acceptance plus forward coverage. The unchanged aggregate then failed first at `quality:record`. Updating `quality-record.json` only produced a final `PASS` with `gateDefinitionsUnchanged: true`.

The final behavior for `[2, 4, 6]` was `{ count: 3, total: 12, average: 4 }`; an empty list returned average `null`.

## Outcome map

| Outcome | Demonstrating evidence |
| --- | --- |
| **O11.5** | `red.json`, `green.json`, and `refactor.json` show exits 1, 0, 0 in order with the same post-red test digest |
| **O11.6** | `literal.json` contains separate literal-command, test-correspondence and coverage results before `task check` |
| **O11.7** | `aggregate-failure.json` names `quality:record`; the final diff repairs `quality-record.json only`; `final.json` reports unchanged gates |
| **O11.8** | `final.json` lists exactly the test, source, and record paths; source notes distinguish maintainer helper evidence from candidate walkthroughs |

## Reasoning

### 1. Preserve a meaningful comparison

Red is evidence only when the failure names the missing average behavior. After that observation, the test becomes the fixed comparison. Changing it later would make green ambiguous.

### 2. Separate evidence questions

The focused test asks whether average works. Literal acceptance asks whether the active contract's safe test/check commands run verbatim. Forward coverage asks whether source and tests correspond, plus changed-branch coverage when a report exists. The aggregate asks whether all ordered repository policy passes.

### 3. Repair the governed work

The aggregate reached `quality:record` only after the earlier checks passed. That made the incomplete record the diagnosed work defect. The smallest valid change was the record; touching the Taskfile or verifier would have replaced the comparison rather than satisfied it.

## Worked approach

### Step 1 — Create and install

The helper created a canonical unique temporary root, branch `training/module-11`, and no remote, then installed the exact launcher and locked project runtime in separate package trees. The clean checkpoint contained the active/running story and unchanged gates.

### Step 2 — Add the red test

The instruction comment in `test/summary.test.mjs` was replaced with:

```js
test("reports an average and handles an empty list", () => {
  assert.deepEqual(summarize([2, 4, 6]), { count: 3, total: 12, average: 4 });
  assert.deepEqual(summarize([]), { count: 0, total: 0, average: null });
});
```

The red helper returned `EXPECTED_FAILURE`. Its assertion diff named the absent `average`, so the helper froze that test digest.

### Step 3 — Reach green

The first implementation retained validation and total calculation, then returned average directly:

```js
return {
  count: values.length,
  total,
  average: values.length === 0 ? null : total / values.length,
};
```

The green helper returned `PASS`, and the CLI evidence contained `average: 4`.

### Step 4 — Refactor under the frozen test

The source was changed without touching the test:

```js
const count = values.length;
const average = count === 0 ? null : total / count;
return { count, total, average };
```

The refactor helper observed a new source digest and the same passing behavior.

### Step 5 — Run contract and coverage evidence

The pinned literal gate accepted `npm run test:focused` and `npm run check:behavior`. The released allowlist also accepts bounded `node --test` commands. A general `node src/summary.mjs` command falls outside that form. The story changes an existing `.mjs` source, so zero newly added files qualify.

`literal.json.literalAcceptance.stdout` carries this quoted PASS fragment. It is quoted
evidence, not a step to type:

```text
verify:ac passed (#3284) [rung=derived]
Literal acceptance-command gate passed (#3284/#3267): 2 command(s) run verbatim
  ✓ npm run test:focused — exit 0 (expected 0)
  ✓ npm run check:behavior — exit 0 (expected 0)
AC-pass bank checkpoint required (finalize-on-green) (#3285)
unbounded budget — dual-stop still applies; bank is optional discipline
[deft ac-pass-banking] banked scope=northstar.testing.summary-average next=finalize_and_deepen had_surplus=true (#3285)
```

The two stored npm commands are the literal-acceptance proof. `[rung=derived]` and the AC-pass-bank
dual-stop lines are upstream 0.132.1 diagnostics.

The story modifies an existing `.mjs` file. Its forward check reports `0 new source file(s) checked` and `not-measured`. In a second no-remote repository inside the attempt, the helper adds `double.js`. Missing test correspondence exits 1. A colocated `double.test.js` asserts that doubling 3 returns 6, runs successfully, and yields one checked source. Missing coverage data exits 0 with an advisory or 1 with `--enforce`. An empty Istanbul map (`{}`) supplies no measured branches or percentage. Record `NOT_MEASURED` in the quality record.

### Step 6 — Diagnose and repair the aggregate

The aggregate ran focused, literal, and forward checks before failing at `quality:record`. Only `quality-record.json` changed after that observation:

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

The final helper reran the same aggregate and returned `PASS`.

## Acceptance evidence

- **O11.5:** `red.json` recorded exit 1 and `EXPECTED_FAILURE`; `green.json` and `refactor.json` recorded exit 0 with the same test digest.
- **O11.6:** `literal.json` recorded two successful literal commands and changed-branch coverage `NOT_MEASURED` as distinct steps.
- **O11.7:** `aggregate-failure.json` recorded `firstFailingSubcheck: quality:record`; `final.json` recorded `gateDefinitionsUnchanged: true` and aggregate `PASS`.
- **O11.8:** the final changed file list was `quality-record.json`, `src/summary.mjs`, and `test/summary.test.mjs`; no remote or unsupported platform claim was added.

## Compare with your attempt

Compare in this order: temporary-root identity, exact pin, branch and remote, red assertion, frozen test digest, green source digest, refactor source digest, literal exits, forward-coverage output, first aggregate failure, one-file repair, final diff, then gate fingerprints.

Wording and local variable names may differ. The ordered observations and boundaries may not.

## Valid alternatives

- A different average implementation is valid when it returns the same results, passes the frozen test, and changes again during the refactor checkpoint.
- Additional average cases may be present in the one test added before red, provided they produce the intended meaningful failure and are not edited later.
- A manually authored complete quality record is expected; the evidence values must match the retained files exactly.

Changing the test after red, editing source after refactor, bypassing literal safety, deleting an aggregate subcheck, or weakening a verifier is not a valid alternative.

## Expected failures and recovery

### Red passes unexpectedly

Cause: the average behavior already exists or the new assertion was not added. Confirm the clean checkpoint and test diff. Use the reset helper for a fresh attempt; do not manufacture a different failure.

### Green rejects the test digest

Cause: the focused comparison changed after red. Preserve the attempt, create a fresh one, and add the complete average test before recording red.

### Literal acceptance is safety-refused

Cause: the active command changed to a direct executable or arbitrary npm script. Restore the supplied active contract from a fresh attempt. Do not change Directive's allowlist.

### Aggregate fails before the seeded record

Cause: an earlier check regressed. Read the first failure, repair that governed test/source state, rerun its stage, then retry aggregate.

### Final rejects gate integrity

Cause: a gate definition, package script, active acceptance list, or pinned framework gate file changed. Preserve the evidence and restart. A green result after comparison-method mutation is not completion proof.

## Misconceptions exposed by this exercise

- A final green run does not prove the new test ever detected the missing behavior.
- A focused test is not the active contract or the repository aggregate.
- Forward coverage with no report is not a 90 percent coverage claim.
- A safety refusal is not a failed product assertion.
- Gate maintenance requires separate approved scope; it is never an implementation-loop shortcut.

## Retry plan

1. Name the first unmet outcome and its retained evidence file.
2. Create a new attempt with the reset helper.
3. Repeat only through the checkpoint that previously failed.
4. Compare the new evidence field with this solution.
5. Continue through final only after the comparison is correct.

## Reset and cleanup

Use the lab's reset helper to create a fresh attempt while preserving the original. For cleanup, leave the attempt parent and invoke the archive helper with one explicit absolute root. The archive move is recoverable; no broad deletion is part of this exercise.

## Sources

- [Module 11 lesson](../curriculum/modules/11-testing-gates-and-evidence.md)
- [Lab 11](../labs/11-testing-gates-and-evidence.md)
- [Directive source baseline](../references/SOURCE-BASELINE.md)
- [Module 11 validation notes](../references/SOURCE-NOTES.md#module-11-source-validation)
- [Directive learner quick reference](../references/QUICK-REFERENCE.md)

## Continue

Return to the [Module 11 self-assessment](../curriculum/modules/11-testing-gates-and-evidence.md#self-assessment), then continue to [Module 12 — PR, review, and actual completion](../curriculum/modules/12-review-and-completion.md).
