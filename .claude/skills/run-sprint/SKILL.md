---
name: run-sprint
description: Inspect the authorized sprint and carry one ready task through the bambiui delivery protocol.
disable-model-invocation: true
---

# Run the sprint

Read AGENTS.md and docs/agent-workflow.md first. Arguments: $ARGUMENTS

If the argument is --audit, perform read-only discovery only: inspect the current issue/PR and CI state where accessible, current branch, HEAD, dirty state and worktrees. Do not create or modify files, branches, worktrees, issues, PRs or settings; do not run tests or delegate. Return a compact list of active work, evidence, gaps and a proposed next task. Treat unavailable data as unknown.

Otherwise, discover the owner-approved sprint scope and priorities from the user's instructions and current GitHub records. Identify the highest-priority task that is authorized, ready, unblocked and not already in flight. If there is no unambiguous choice or acceptance criteria, stop and ask for the missing decision. Do not infer authorization merely from a label.

For the selected task, preserve other worktrees. Use the owner's current local worktree under the shared-worktree and visibility rules in docs/agent-workflow.md; do not create another checkout or request agent worktree isolation. Read only relevant project documentation and code, plan the smallest complete change and implement it on an authorized branch in that same worktree. Validate and review according to docs/agent-workflow.md. Reuse trustworthy matching evidence; run focused extra checks when the risk or acceptance criteria require them. Do not skip required CI. Track the candidate and note failures, skips and untested areas.

Within the user's explicit authorization and repository permissions, prepare the commit and PR and check the current CI and review state. Resolve actionable findings within scope. Stop for blockers or approval boundaries; do not merge, publish, deploy, change permissions or expand the roadmap without owner approval. Never reset or delete unrelated work.

At a safe boundary give a concise checkpoint: task and PR, branch/worktree, HEAD and dirty state, completed work, validation evidence with links, unresolved risks and next step. Do not claim completion or a green check without current evidence.
