---
name: handoff
description: Prepare a concise task checkpoint for a fresh session without transferring credentials or thinking.
disable-model-invocation: true
---

# handoff

Arguments: $ARGUMENTS

Read AGENTS.md and docs/project-management.md. Read docs/agent-workflow.md when present; if unavailable, report the prerequisite and do not treat this as rollout approval. This command is read-only and can report missing evidence; do not write files, change GitHub or refs, run tests, delegate or change settings.

Use the actual issue/package, PR, branch/worktree, HEAD/base and dirty state, current evidence and visible task context. Preserve verified acceptance, decisions, changed paths, current review/CI findings, uncommitted work, pending dependencies, approval boundaries and exact next action. Say unknown when a record is missing. Keep the result concise, link evidence instead of copying logs, and exclude credentials, private notes, personal data and hidden reasoning.

Return the checkpoint in the conversation only. The owner may save it in an approved private local location or copy the non-sensitive record to GitHub; do not write files, publish, switch accounts, commit or stash here. In the next session verify current Git/PR state against the handoff before acting. If quota interruption prevented a handoff, recover from existing records and flag gaps. Do not repeat completed matching work or treat the handoff as permission to continue.
