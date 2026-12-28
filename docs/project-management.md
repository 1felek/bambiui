# Project management and delivery coordination

This is the management companion to the delivery protocol proposed in [PR #148](https://github.com/1felek/bambiui/pull/148). It is independent of the AI provider or IDE. It does not approve product work, change the roadmap, or grant permissions. Keep the current sprint's delivery and acceptance plans intact. The companion skills require the reviewed delivery protocol to be present locally before executing work; merging this document alone is not authorization to run them.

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
| Execution lead (e.g. the primary Claude session) | Technical plan, isolated implementation, validation, delegation when justified, PR and handoff | No scope expansion, merge, publish, deploy or permission changes without approval |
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

For interactive task selection, use `/issues` to list open issues, milestones, dependencies and existing PRs without writes. Selecting a number is inspection only; explicit authorization and the existing delivery preconditions are required before `/implement-issue` or resuming work. No duplicate implementation is allowed.

Before planning a sprint, inspect the actual open issues/PRs and roadmap. A milestone, priority or release-blocker label does not authorize work. For a proposed task record objective, scope and exclusions, observable acceptance, dependencies, risks, required tests/review and delivery limits. Preserve issue-specific requirements. In particular, umbrella issues can have package-level approvals and acceptance: #110 is not done simply because a package merges; follow its published order and closure criteria. Avoid starting duplicate work. Do not introduce automatic issue-closing keywords when an umbrella or release gate must remain open.

## Checkpoint and merge decision

Use one concise record per candidate rather than repeated full chat reports:

- Issue/package and PR links; authorized scope; branch/worktree, HEAD and base; dirty state (or unknown remotely).
- Completed acceptance criteria with evidence; pending criteria and dependencies.
- Validation: command or CI job, outcome, time, environment, candidate/base, artifact/run links, failures/skips and gaps.
- Independent review: reviewer, independence from author, exact reviewed candidate, findings and resolution, verdict.
- Next action, owner decisions needed, and who is responsible.

Inspect current PR diff, head/base, CI and review records again before a merge recommendation. Required checks on main at the time of writing are Build and browser acceptance and Windows CLI; React 18 also runs and has issue-specific requirements for #110. Verify current rules and acceptance rather than relying on this snapshot. Independent review is an existing development gate even where GitHub does not enforce approvals; no self-review exception is introduced here, including for documentation. Reuse matching evidence only under the delivery protocol; rerun affected checks when inputs or candidate change. Required CI, issue-specific reproduction, platform and release gates are never replaced by local checks. No merge, issue closure, publish or deployment is authorized by this guide.

Record material decisions in the relevant issue/PR (or a reviewed spec amendment), including date, owner decision, alternatives/constraints and affected scope/gates. Do not duplicate the approved roadmap into a second mutable backlog.

## Session boundaries

Prefer an existing session for the same bounded task; at a safe boundary, use the checkpoint above. On a fresh session or authorized account transition, read the actual issue, PR, Git state and concise handoff. Keep private scratch local, exclude credentials and hidden reasoning, and do not assume previous thinking is portable. A handoff does not authorize additional tasks or bypass approvals. Do not change or automate authentication as part of this workflow.

## Pilot

Only after #148 and this companion are reviewed, required CI passes and the owner approves rollout (and current sprint work is safe):

1. In a clean disposable checkout, record Claude Code and Zed/ACP versions and confirm the project skills are listed. Run the existing `/run-sprint --audit`, `/checkpoint` and `/issues` with no write authorization; verify no tracked/untracked files, refs, issues, PRs or settings changed, and no tests or delegated agents ran.
2. Verify `/issues` handles pagination, incomplete access, blocked and in-flight tasks, and a bare numeric selection without starting work. Try missing/ambiguous issue, unauthorized task, unresolved dependency and competing PR scenarios with read-only discovery. Verify that execution stops rather than guessing. Test review against a supplied candidate, including stale HEAD or missing diff/evidence; verify no write and no false pass. Check that the reviewer exposes only its declared read tools in the client.
3. Only after a separately approved bounded pilot task, compare `/implement-issue`, `/validate`, `/review-pr` and handoff with the existing workflow; retain all required CI and independent review. Check a fresh thread can recover exact candidate and next step, and that stale evidence is not reused.
4. Record correctness, time, repeated checks, review findings, missing evidence, quota observations if available and any client incompatibilities. A successful slash-command listing is not proof of execution, permission isolation or savings. If Zed/ACP cannot honor a definition, stop or use the authorized native CLI workflow after checking it; do not grant broader permissions to make it work.

Official syntax references: [Claude Code skills](https://code.claude.com/docs/en/skills) and [subagents](https://code.claude.com/docs/en/sub-agents). The definitions are a pilot, not a verified ACP integration. No settings, hooks, MCP configuration, automatic scheduling or permission grants are introduced.
