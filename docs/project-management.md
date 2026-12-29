# Project management and delivery coordination

This is the management companion to the delivery protocol merged in [PR #148](https://github.com/1felek/bambiui/pull/148). It is independent of the AI provider or IDE. It does not approve product work, change the roadmap, or grant permissions. Keep the current sprint's delivery and acceptance plans intact. The companion skills require the reviewed delivery protocol to be present locally before executing work; merging this document alone is not authorization to run them.

## Sources of truth

- Product direction and dependencies: [roadmap](mvp/roadmap.md). Post-MVP direction is not implementation authorization.
- Product contracts and gates: [contract](mvp/contract.md), [acceptance](mvp/acceptance.md), [component API](mvp/component-api.md), [findings](mvp/findings.md), [issue drafts](mvp/issue-drafts.md) and approved issue-specific amendments. Prefer the approved amendment over superseded text; preserve historical evidence.
- Delivery state: current GitHub issues, milestones, PRs, reviews and CI, anchored to actual links and SHAs. Local Git state is authoritative for uncommitted work; a remote manager cannot certify a local worktree.
- Reconcile contradictions with the owner. A missing record, inaccessible check or stale report is unknown, not a pass.

## Responsibilities

| Role | Owns | Boundary |
| --- | --- | --- |
| Owner | Product direction, authorized sprint/package scope, priorities, exceptions allowed by existing policy, merge and release authorization | Authorization does not waive gates |
| Management (e.g. ChatGPT) | Issue proposals, dependency and scope reconciliation, acceptance criteria, checkpoints, decision records and merge recommendations | Does not certify unrun tests or its own changes as independent |
| Execution lead (e.g. the primary Claude session) | Technical plan, implementation in the owner's current worktree, validation, delegation when justified, PR and handoff | No scope expansion, merge, publish, deploy or permission changes without approval |
| Independent reviewer | Candidate-specific findings, acceptance and risk checks, verdict | Must not have authored the change; a separate context alone does not prove independence |

Management can propose or update issue metadata only within owner authorization. It does not overwrite implementation evidence or automatically close issues. An assistant's permission to edit an issue is not permission to implement it.

## Planning and status

Use existing GitHub milestones and labels (for example `area:cli`, `priority:p2`, `release-blocker`). No new labels, board, bot, or access is needed. Record status in the issue/PR only when explicitly authorized; otherwise report it. These are descriptive workflow states, not new GitHub labels:

| State | Evidence |
| --- | --- |
| Backlog | Proposed task; no start authorization |
| Ready | Explicit owner authorization, clear acceptance, dependencies satisfied, no competing implementation |
| In progress | Identified branch/worktree and current task |
| Review | PR and validation evidence available; review or CI outstanding |
| Blocked | Specific dependency, missing access, finding or owner decision |
| Ready for merge decision | Current candidate meets scope, required CI, independent review and issue-specific gates; owner approval still needed |
| Done | Merged and applicable acceptance verified; close only with authorization |

For interactive task selection, use `/issues` to list open issues, milestones, dependencies and existing PRs without writes. Selecting a number is inspection only; explicit authorization and the existing delivery preconditions are required before implementation or resuming work. No duplicate implementation is allowed. If an active sprint is not established by the owner's decision and current records, show the milestone groups without guessing an active sprint.

### Daily operator flow

1. After rollout approval, open the repository root in a fresh Claude Agent thread. Use `/issues` to discover work or `/run-sprint --audit` for a read-only sprint audit. The primary session reads this guide and the delivery protocol before any new execution, including `/run-sprint`.
2. Select an actual issue/package. A bare number only inspects. To proceed without repeated prompts, explicitly authorize the bounded implementation and permitted delivery actions (for example, "Implement #123 and allow branch creation, local changes and checks, commit, feature-branch push and PR creation"). Previously recorded, current owner authorization can be reused for its exact scope, not assumed from a label, milestone, command or handoff. No merge, release, deployment or expanded scope is implied.
3. The owner can invoke `/implement-issue 123` with that authorization already established, or give the explicit implementation instruction in ordinary text after selection. In the latter case the primary session follows the shared delivery protocol directly after ending discovery; do not automatically invoke a user-only skill. If the client needs a manual slash invocation, ask for that command rather than claiming it ran. The same rule applies to other manually invoked skills.
4. If there is an existing PR/worktree, continue only with explicit authorization for that work and after verifying its ownership, state and candidate. Do not start a second branch for the same work. A missing or incomplete PR/dependency inventory blocks new implementation until reconciled. A selected release gate or umbrella may require a specific package and separate approvals.
5. Use the owner's current local worktree for the primary session and all helpers, following the shared-worktree and visibility rules in the delivery protocol. Deliver one bounded task; record validation and independent review evidence on the authorized PR or checkpoint. Stop at a merge/release decision, blocker, missing review or exhausted authorized scope. The manager can inspect GitHub without chat transcript forwarding. An independent reviewer who did not author the change must check the exact candidate and execute any separately required reproductions; the read-only `/review-pr` and reviewer helper are not substitutes for such tests. Do not self-approve.


Before planning a sprint, inspect the actual open issues/PRs and roadmap. A milestone, priority or release-blocker label does not authorize work. For a proposed task record objective, scope and exclusions, observable acceptance, dependencies, risks, required tests/review and delivery limits. Preserve issue-specific requirements. In particular, umbrella issues can have package-level approvals and acceptance: #110 is not done simply because a package merges; follow its published order and closure criteria. Avoid starting duplicate work. Do not introduce automatic issue-closing keywords when an umbrella or release gate must remain open.

## Checkpoint and merge decision

Use one concise record per candidate rather than repeated full chat reports:

- Issue/package and PR links; authorized scope; branch/worktree, HEAD and base; dirty state (or unknown remotely).
- Completed acceptance criteria with evidence; pending criteria and dependencies.
- Validation: command or CI job, outcome, time, environment, candidate/base, artifact/run links, failures/skips and gaps.
- Independent review: reviewer, independence from author, exact reviewed candidate, findings and resolution, verdict.
- Next action, owner decisions needed, and who is responsible.

Inspect current PR diff, head/base, CI and review records again before a merge recommendation. Required checks on main at the time of writing are Build and browser acceptance, Windows CLI and React 18; Consumer projects also runs and is required once the owner adds it. Verify current rules and acceptance rather than relying on this snapshot. Independent review is an existing development gate even where GitHub does not enforce approvals; no self-review exception is introduced here, including for documentation. Reuse matching evidence only under the delivery protocol; rerun affected checks when inputs or candidate change. Required CI, issue-specific reproduction, platform and release gates are never replaced by local checks. No merge, issue closure, publish or deployment is authorized by this guide.

Record material decisions in the relevant issue/PR (or a reviewed spec amendment), including date, owner decision, alternatives/constraints and affected scope/gates. Do not duplicate the approved roadmap into a second mutable backlog.

## Session boundaries

Prefer an existing session for the same bounded task; at a safe boundary, use the checkpoint above. Use `/handoff` for a read-only summary, or explicitly invoke `/handoff --save` after rollout approval to save the non-sensitive summary to the current worktree's ignored `.agent/HANDOFF.md`. Verify the path is ignored and untracked first; never overwrite a different task's note or follow a symlink. This local file is optional, is not a second backlog and is not shared across separate checkouts. Preserve durable non-sensitive evidence on the authorized PR when allowed. On a fresh session or authorized account transition, read the actual issue, PR, Git state and concise handoff; if using the same worktree, read the local handoff if present. A missing or stale file is not evidence. Keep private scratch local, exclude credentials and hidden reasoning, and do not assume previous thinking is portable. A handoff does not authorize additional tasks or bypass approvals. Do not change or automate authentication as part of this workflow.

## Pilot

Only after #148 and this companion are reviewed, required CI passes and the owner approves rollout (and current sprint work is safe):

1. In the owner's designated clean local worktree (do not create a separate checkout), record Claude Code and Zed/ACP versions and confirm the project skills are listed. Run the existing `/run-sprint --audit`, `/checkpoint` and `/issues` with no write authorization; verify no tracked/untracked files, refs, issues, PRs or settings changed, and no tests or delegated agents ran.
2. Verify `/issues` handles pagination, incomplete access, blocked and in-flight tasks, and a bare numeric selection without starting work. Try missing/ambiguous issue, unauthorized task, unresolved dependency and competing PR scenarios with read-only discovery. Verify that execution stops rather than guessing. Test review against a supplied candidate, including stale HEAD or missing diff/evidence; verify no write and no false pass. Check that the reviewer exposes only its declared read tools in the client.
3. Only after a separately approved bounded pilot task, compare `/implement-issue`, `/validate`, `/review-pr` and handoff with the existing workflow; retain all required CI and independent review. Verify that the primary session and each helper use the exact same worktree root, do not create another checkout, serialize writes and conflicting checks, preserve existing changes, and expose commands, diffs and results. Check a fresh thread can recover exact candidate and next step from Git/PR and the optional saved handoff. Verify the default handoff writes nothing, --save writes only the ignored file with owner consent, rejects a tracked path or symlink and does not overwrite a different task. Verify stale evidence is not reused.
4. Record correctness, time, repeated checks, review findings, missing evidence, quota observations if available and any client incompatibilities. Confirm that user-only skills are not automatically invoked, that explicit text authorization works without nested skill calls, and that /run-sprint follows the rollout gate. A successful slash-command listing is not proof of execution, permission isolation or savings. If Zed/ACP cannot honor a definition, stop or use the authorized native CLI workflow after checking it; do not grant broader permissions to make it work.

Official syntax references: [Claude Code skills](https://code.claude.com/docs/en/skills) and [subagents](https://code.claude.com/docs/en/sub-agents). The definitions are a pilot, not a verified ACP integration. No settings, hooks, MCP configuration, automatic scheduling or permission grants are introduced.
