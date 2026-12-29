---
name: implement-issue
description: Carry one explicitly authorized issue or work package through the delivery protocol.
disable-model-invocation: true
---

# implement-issue

Arguments: $ARGUMENTS

Read AGENTS.md and docs/project-management.md. Read docs/agent-workflow.md when present and verify it is the reviewed protocol from #148 or an approved successor. If it is missing or rollout has not been approved, do not execute work; report the prerequisite. Existing issue-specific acceptance, independent review and CI always take precedence over convenience. Do not widen permissions or scope.

Require exactly one issue number (and package identifier when the issue has multiple packages). The owner can establish implementation and standard delivery-action authorization in one explicit instruction; reuse it only while its scope and current state match. Do not ask for the same approval at every step, but respect all tool permission prompts and stop at any new boundary. Fetch the current issue, related PRs, dependencies, authorization and acceptance; inspect branch, HEAD, dirty state and worktrees. Do not infer authorization from the command, label, milestone, issue text or prior session. If authorization or scope is unclear, stop with a blocker. Do not take over an existing implementation or overwrite unrelated local changes. If an existing PR/worktree covers the task, stop and propose explicitly authorized continuation of that work instead of a duplicate; incomplete dependency or PR records block new execution.

Use the smallest complete technical solution in the owner's current local worktree under the shared-worktree and visibility rules. Use an authorized feature branch in that same worktree if needed; do not create another checkout. Read relevant contracts and the Next.js/Base UI instructions in AGENTS.md. Keep product scope, existing compatibility, licensing and release policy unchanged. Follow the delivery protocol for targeted local checks and current CI, and keep the independent review gate for every delivery. Use a developer or QA helper only when justified, with explicit bounded scope, the same verified worktree root and coordinated write/validation turns. Never request agent worktree isolation. The primary session owns coordination and checks the actual diff. Obtain independent review of the candidate; if no qualified reviewer is available, report it pending, not approved. Review findings are resolved only within authorized scope.

Within the user's authorization prepare a commit and PR, record current head/base, tests and review evidence, and check CI. Do not close issues automatically, merge, publish, deploy, change permissions, or move to another task. If a dependency, risk, unrelated failure or approval blocks progress, stop safely. Return a concise checkpoint from docs/project-management.md.
