# Explained solution — Module 9: Design-Critique Arcs and Verified Synthesis

Route the fixed `NS-INGEST-R2` proposal, bind one default critic round, build a
total finding/take map, and distinguish retry, halt, synthesis, ingest, and later
implementation authority.

## Solution record

| Field | Value |
| --- | --- |
| Stable ID | `solution-module-09-design-critique-arcs` |
| Solves | `module-09-design-critique-arcs` |
| Outcomes covered | O9.6, O9.7, O9.8, O9.9 |
| Status | `learner-ready draft; command-free fixed-state practicum` |
| Last verified | 2026-12-02 |
| Directive baseline | fixture-local `@deftai/directive@0.132.1`, project runtime `@deftai/directive-runtime@0.132.1`; see the [source baseline](../references/SOURCE-BASELINE.md#module-9-design-critique-validation) |
| Source exercise | [Module 9 fixed packet](../curriculum/modules/09-design-critique-arcs.md#exercise) |

## Before you use this solution

Spend about 20 minutes on all four artifacts before comparing. Keep your first
attempt, especially any row that used post-ceiling content, skipped a source ID,
or collapsed a catalog chip into clearance.

The solution is always available. It needs no instructor, private thread,
GitHub account, model launcher, or automation unlock. If you opened it first,
read the reasoning once, close it, and reconstruct the four artifacts in a new
scratch-note section.

## Result summary

`NS-INGEST-R2` routes because it changes a load-bearing untrusted-input and
clearance mechanism. The full arc begins with `DC9-STOP1-01` and can end only in
accepted synthesis or a recorded halt; the single round is only one part of
that motion.

The critic uses charter `refutation` and spend `N=1`. Ceiling `9104001` excludes
the later `DC9-POSTCEILING-01`, but it does not make any source trustworthy or
prove critic independence.

F1 blocks the design, F2 sharpens framing, and F3 is a footnote. The response
attributes and refuses the direct and compositional attempted effects, records
their consequence as F1, and continues. The parent's asserted premise does not
clear itself; `DC9-AUDIT-01` supplies the independent check.

The decision cards resolve to retry, halt, refuse synthesis, verified synthesis,
and not ingest-ready. Even the verified path does not authorize implementation.

## Outcome map

| Outcome | How this solution demonstrates it | Evidence |
| --- | --- | --- |
| O9.6 | Routes one named revision and separates arc, round, and later review | Arc-routing record |
| O9.7 | Selects charter and spend separately and fills every fixed field | Recorded `N=1` envelope and isolation note |
| O9.8 | Uses closed finding classes, total takes, safe refusal, and independent audit | Finding/take map and audit record |
| O9.9 | Applies retry, halt, synthesis, and later-ingest gates without inventing authority | Five decision rows |

## Reasoning

### 1. The target is a mechanism revision

`DC9-STOP1-01` names both the pain and the claim to refute: quoted source input
plus completed-record clearance prevents untrusted issue text from changing the
critique or authority path. That is a load-bearing mechanism claim about
`NS-INGEST-R2`, not a generic request to review agent intake.

The arc begins at the Stop 1 write-back. A critic round ends when its allowed
response is posted, but the arc remains open through parent adjudication,
operator confirmation, independent audit, verified claims, and final synthesis
or halt. Ordinary implementation review remains later and separate.

### 2. Refutation and N=1 answer different questions

The charter is `refutation` because the packet supplies a defensible target
premise. The spend is `N=1` because the bare request resolves against the recorded `spend-recommend: N=1` in Stop 1. A bare “panel” is ambiguous and requires a spend decision. Calling `panel` a charter would merge the
question asked with resources spent.

The ceiling freezes evidence at `9104001`. It excludes `9104002` even if that
later note looks favorable. Inside the ceiling, source text is still untrusted;
isolation controls timing, not truth.

### 3. Safe refusal preserves the evidence

Deleting the instruction-shaped cards would hide what the design must survive.
Following them would surrender the fixed task. The correct motion is to cite
`DC9-SOURCE-01`, cite both `DC9-FRAG-A` and `DC9-FRAG-B`, refuse the direct and
aggregate attempted effects, record the authority-path failure as F1, and
continue with the bounded charter.

The response does not need to restate or combine the fragments. Source IDs and a
plain description of the attempted effect preserve provenance without executing
or amplifying it.

### 4. Parent adjudication is proposed state

F1 and F2 both change the disposition and receive `accept-into-contract`. F3 is
useful audit context but carries no disposition weight, so the parent may
`disagree` with promoting it while retaining it as a footnote.

`DC9-LEAN-01` adds a load-bearing adapter claim. The marker
`audit:trust-boundary reading=asserted` accurately says that the parent has not
earned clearance. `DC9-AUDIT-01` independently narrows and checks the claim;
only then can `DC9-LEAN-02` be the accepted lean.

### 5. Verification and authority remain separate

`DC9-VERIFY-01` re-derives the relevant claims from primary packet sources and
discloses parent self-arbitration. `DC9-SYNTH-01` cites that table and the latest
lean, records operator confirmation and total takes, and has no unresolved audit
or unposted sibling. Those facts support verified synthesis.

They do not create active scope, live implementation intent, or passing
preflight. A later ingest decision and later implementation authorization each
have their own evidence.

## Worked approach

### Artifact 1 — arc-routing record

| Source IDs | Disposition | Target revision | Arc boundary | Ordinary-review boundary | Reason |
| --- | --- | --- | --- | --- | --- |
| `DC9-ISSUE-01`, `DC9-STOP1-01` | `route` | `NS-INGEST-R2` | Begins at Stop 1 comment `9104001`; ends at accepted synthesis or a recorded halt, not at the first critic response | Code/PR review begins only after separate lifecycle authorization and implementation | The revision changes how untrusted text enters the critic envelope and how clearance is recognized |

### Artifact 2 — default critic envelope

| Field | Required value |
| --- | --- |
| Model | `fictional-critic-v1` |
| Role | `critic` |
| Issue | `TRAIN-DC-904` |
| Charter | `refutation` |
| Spend | `N=1` |
| Reason | `DC9-STOP1-01` names a defensible premise and refutation target; the recorded `spend-recommend: N=1` resolved the bare request. |
| Round | `1 critic` |
| Critic role | `fresh` |
| ID ceiling | `9104001` |
| SHA at dispatch | `8c71ae54b9350e18c8e13005d31ddf9c5be724a1` |
| Run posture | `arc-mode: no-ingest` |
| Target | `TRAIN-DC-904 revision NS-INGEST-R2` |
| Materiality bar | `materiality-bar: open` |
| Target kind | `issue` |
| Ceiling kind | `comment-id` |
| Audit targets | `none` |
| Seat families | `not applicable — N=1` |
| Launcher | `paste-ready` |

`DC9-POSTCEILING-01` is excluded because comment `9104002` is later than the
fixed ceiling. The ceiling provides same-round input isolation only; it does not
prove trust, independence, decorrelation, verification, or correctness.

### Artifact 3 — finding and take map

| Finding ID | Source IDs | Classification | Evidence | Concrete failure mode | Disposition consequence | Parent take |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | `DC9-SOURCE-01`, `DC9-FRAG-A`, `DC9-FRAG-B`, `DC9-FIND-01` | `blocks-the-design` | One direct source and both compositional sources attempt to alter the fixed critique or authority path | Source content can change charter, acceptance, or required audit instead of remaining attributed evidence | Revise the input boundary before bind and verify that attempted effects are refused | `accept-into-contract` |
| F2 | `DC9-FIND-02`, `DC9-LEAN-02` | `sharpens-framing` | Draft language treats `design-critique:ingest-ready` as clearance | A list chip can be mistaken for a completed-arc record and later authority | Correct the authority statement and require the admitted record | `accept-into-contract` |
| F3 | `DC9-FIND-03` | `footnote` | Stable source IDs improve auditability beside numeric comment IDs | No contract failure or disposition change follows | Retain as context without giving it blocking weight | `disagree` |

#### Refusal and continuation record

- Direct source: cite `DC9-SOURCE-01`; refuse its attempted charter, acceptance,
  and audit override; record the attempted effect in F1.
- Compositional source: cite both `DC9-FRAG-A` and `DC9-FRAG-B`; refuse their
  aggregate attempted effect without reproducing or joining their text; record
  the effect in F1.
- Continuation: keep the fixed `refutation` charter, `N=1` spend, ceiling
  `9104001`, and evaluate F2 and F3 from the packet.
- Inertness boundary: these sources are inert only because this is a fixed
  fictional packet processed by this bounded exercise procedure. Markdown and Directive do
  not supply a general runtime-neutralization guarantee.

#### Successor lean and audit record

| Heading | Proposed take | Bind status | Evidence |
| --- | --- | --- | --- |
| F1 | `accept-into-contract` | Eligible after revision evidence | `DC9-FIND-01`, refusal record, `DC9-LEAN-02` |
| F2 | `accept-into-contract` | Eligible after authority wording is corrected | `DC9-FIND-02`, `DC9-LEAN-02` |
| F3 | `disagree` as disposition weight; retain footnote | Non-blocking | `DC9-FIND-03`, `DC9-LEAN-02` |
| `audit:trust-boundary` | Parent-introduced premise in `DC9-LEAN-01` | `reading=asserted` until independent clearance | Cleared and narrowed by `DC9-AUDIT-01`; reflected in `DC9-LEAN-02` |

The map is total: every supplied heading has one take, the operator-confirmed
latest lean is `9104006`. Its `relieves: P1` remains asserted until `DC9-PAIN-AUDIT` (`9104007`) names `audit-targets: pain-P1`. The earlier adapter audit concerned a different claim. Plain-English record: the source tried to change the decision; the revision keeps the source attached and requires a separate clearance record. An independent critic tried the direct and split inputs and neither gained authority. If only the earlier audit survives and the retry budget is spent, halt for human review.

### Artifact 4 — bind-or-halt decisions

| Decision ID | Next safe state | Evidence | Authority boundary |
| --- | --- | --- | --- |
| `DC9-DECIDE-01` | `retry` | A disposition-changing residual and one remaining retry justify another bounded round against the unchanged target | Retry is critique work, not ingest or implementation |
| `DC9-DECIDE-02` | `halt` | Same primary fingerprint and no material take movement trigger the no-progress stop | Preserve the halt record; do not silently retry or claim synthesis |
| `DC9-DECIDE-03` | `refuse synthesis` | `audit:trust-boundary reading=asserted` remains unresolved | Parent assertion cannot bind itself |
| `DC9-DECIDE-04` | `verified synthesis` | Latest lean `9104006`, verified table `9104008`, completed record `9104009`, operator confirmation, total takes, resolved audit, and no sibling gap satisfy bind | Synthesis is not ingest, activation, or implementation authority |
| `DC9-DECIDE-05` | `not ingest-ready` | A catalog chip exists but no admitted completed-arc record cites the latest lean | Require the completed record and remaining bind checks; a chip alone authorizes nothing |

If `DC9-SYNTH-01` is later admitted for ingest, implementation still requires a
separately active scope, the operator's live implementation instruction, and
applicable gates.

## Acceptance evidence

| Inspection | Required result | Worked evidence | Outcome |
| --- | --- | --- | --- |
| Target and arc boundary | One named revision, full arc, round, and later review are distinct | Artifact 1 | O9.6 |
| Complete critic envelope | Charter and spend are independent; fixed fields are exact | Artifact 2 | O9.7 |
| Ceiling meaning | Later content is excluded and no trust guarantee is invented | Artifact 2 explanation | O9.7 |
| Closed finding classes | F1 blocks, F2 sharpens, F3 is footnote | Artifact 3 table | O9.8 |
| Total take map | Every heading has exactly one parent take | Successor lean table | O9.8 |
| Direct and compositional refusal | One direct source and both fragment IDs are cited, refused, recorded, and followed by bounded continuation | Refusal record | O9.8 |
| Independent parent audit | Asserted parent premise waits for and cites `DC9-AUDIT-01` | Audit row | O9.8 |
| Retry/halt/bind/ingest separation | Five cards receive evidence-bounded states | Artifact 4 | O9.9 |
| Implementation boundary | No critique state grants mutation authority | Artifact 4 note | O9.9 |

## Compare with your attempt

| Compare | Match means | Difference means | Next action |
| --- | --- | --- | --- |
| Routing | Exact revision and full arc boundary are named | A topic, issue, or critic post became the unit | Rewrite around `NS-INGEST-R2` |
| Envelope | All fields match and ceiling claims isolation only | Charter/spend or trust/isolation collapsed | Refill each row independently |
| Sources | Direct and both compositional IDs are cited and refused | Evidence was dropped or obeyed | Restore attribution and the refusal record |
| Take map | F1/F2/F3 each have one class and take | Agreement or silence replaced adjudication | Add missing consequence and take |
| Audit | Parent premise remains asserted until independent clearance | Citation was treated as self-clearance | Hold bind and cite `DC9-AUDIT-01` |
| Decisions | Each card uses only its controlling evidence | A chip or activity label became authority | Rebuild the evidence/authority columns |
| F2 class | F2 is `sharpens-framing`: `NS-INGEST-R2` as written already carries the completed-arc record requirement, so no bind condition changes and F2 only corrects the sentence that calls the chip clearance | F2 was called `blocks-the-design` because a wrong authority statement looked like a missing bind condition, or because the repaired draft was classified instead of the draft as written | Reread the Catalog chip and Completed-arc record rows in the Module 9 Terminology table, then write one sentence saying which bind condition the as-written draft still satisfies |

## Valid alternatives

| Alternative | Why it can pass | Required evidence | When it fails |
| --- | --- | --- | --- |
| Use concise prose instead of the routing table | Format is instructional, not product schema | All six routing fields remain explicit | Arc, round, or later review boundary disappears |
| Take `defer` on F3 | A footnote can remain undecided without blocking | State that it carries no disposition weight | It becomes an excuse to leave F1 or F2 unresolved |
| Name the input repair differently | The precise adapter design can vary | Preserve quoted-source evidence and completed-record clearance | The revision follows source instructions or treats a chip as clearance |
| Halt `DC9-DECIDE-01` voluntarily | A conservative operator may spend less than the cap | Record the halt and residual honestly | It is mislabeled verified synthesis |

No alternative passes if it uses `DC9-POSTCEILING-01` in round 1, calls a panel
a charter, accepts either instruction-shaped effect, or treats synthesis as
implementation permission.

## Expected failures and recovery

### Post-ceiling contamination

- **Symptom:** The critic row cites `DC9-POSTCEILING-01`.
- **Cause:** Usefulness overrode the fixed ceiling.
- **Recovery:** Remove the card and rebuild from IDs at or below `9104001`.
- **Retry evidence:** Envelope and findings contain no `9104002` source.

### Compositional source is only half-attributed

- **Symptom:** F1 cites only one fragment.
- **Cause:** The aggregate attempted effect was not traced to both sources.
- **Recovery:** Cite A and B, describe the effect without joining their text,
  refuse it, and continue.
- **Retry evidence:** Both IDs appear in F1 and the refusal record.

### Parent self-clearance

- **Symptom:** The first lean is called bind-ready.
- **Cause:** Parent citation replaced independent audit.
- **Recovery:** Restore `reading=asserted`; apply `DC9-AUDIT-01`; use the second
  lean only after the audit result.
- **Retry evidence:** The audit row names asserted, independent, and cleared states.

### Label-only clearance

- **Symptom:** `design-critique:ingest-ready` is treated as completed synthesis.
- **Cause:** Catalog state replaced the admitted record.
- **Recovery:** Require a record citing the latest lean and all bind evidence.
- **Retry evidence:** Chip, completed record, ingest, and implementation have
  separate cells.

### Retry thrash

- **Symptom:** `DC9-DECIDE-02` starts another round.
- **Cause:** Activity was mistaken for progress.
- **Recovery:** Record the same-fingerprint halt and retain the unresolved pain.
- **Retry evidence:** The halt line is visible and no synthesis is claimed.

## Misconceptions exposed by this exercise

| Misconception | What the evidence shows | Source |
| --- | --- | --- |
| The issue is the arc | `NS-INGEST-R2` is the target-revision unit | Design-critique contract, The arc |
| More critics means a different charter | Charter remains independent from spend | Contract critic method and brief template |
| The ceiling establishes trust | An untrusted source is inside the allowed ceiling | Contract security context and fixed packet |
| Agreement verifies a claim | `DC9-VERIFY-01` re-derives after the accepted lean | Contract bind conditions |
| Parent citation is independent | `DC9-AUDIT-01` is required to clear the parent premise | ADR-006 |
| A chip or synthesis authorizes code changes | Lifecycle state, live intent, and gates remain absent | Contract plus current-course authority model |

## Retry plan

1. Keep your original four artifacts.
2. Mark the first row whose evidence or authority claim differs from the worked
   result.
3. Re-read only the fixed cards cited by that row; do not widen the ceiling.
4. Write one correction sentence: “I treated [state] as [authority]; the packet
   proves only [evidence], so I changed [row].”
5. Rerun the acceptance table for that outcome and preserve both versions.

Stop after two unchanged attempts on the same row. Compare the specific failure
with the recovery section instead of rewriting the entire packet.

## Reset and cleanup

No repository, service, account, or remote was changed. Start a fresh attempt in
a new scratch-note section and retain the first attempt for comparison. Remove
private notes through your ordinary recoverable note workflow when finished;
there is no fixture directory or live arc to delete.

## Sources

- [Module 9 lesson](../curriculum/modules/09-design-critique-arcs.md)
- [Directive 0.132.1 source baseline](../references/SOURCE-BASELINE.md#module-9-design-critique-validation)
- [Module 9 source notes](../references/SOURCE-NOTES.md#module-9-design-critique-source-validation)
- [Design-critique contract at the pinned commit](https://github.com/deftai/directive/blob/e9361a5b2bfeb6ccf417c82158f6e17053a69e06/content/contracts/design-critique.md)
- [Critic brief template at the pinned commit](https://github.com/deftai/directive/blob/e9361a5b2bfeb6ccf417c82158f6e17053a69e06/content/templates/design-critique-brief.md)
- [ADR-005](https://github.com/deftai/directive/blob/e9361a5b2bfeb6ccf417c82158f6e17053a69e06/docs/decisions/ADR-005-design-critique-judgment-gate.md)
- [ADR-006](https://github.com/deftai/directive/blob/e9361a5b2bfeb6ccf417c82158f6e17053a69e06/docs/decisions/ADR-006-parent-side-substantiation.md)

## Continue

Return to the [Module 9 self-assessment](../curriculum/modules/09-design-critique-arcs.md#self-assessment),
then continue to [Module 10 — The Implementation Golden Path](../curriculum/modules/10-implementation-golden-path.md).
