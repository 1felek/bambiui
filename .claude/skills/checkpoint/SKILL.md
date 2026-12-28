---
name: checkpoint
description: Audit current delivery state and identify pending decisions without advancing tasks.
disable-model-invocation: true
---

# checkpoint

Arguments: $ARGUMENTS

Read AGENTS.md and docs/project-management.md. Read docs/agent-workflow.md when present; if unavailable, report the prerequisite and do not treat this as rollout approval. This command is read-only and can report missing evidence; do not write files, change GitHub or refs, run tests, delegate or change settings.

Inspect the current authorized sprint or explicitly named issue/PR using existing permitted read access. Report the actual open work and current issue/PR/head/base, required CI and independent-review status, dependencies and owner decisions; inspect local branch/worktree/dirty state when available. Distinguish merged, accepted and closed; a package is not automatically a completed umbrella issue. Use the status definitions and concise record in docs/project-management.md. Treat unavailable access, missing evidence and stale review as unknown. Identify a proposed next action only; do not select it for execution. No file writes, branch changes, issue updates, PR changes, tests or delegation.
