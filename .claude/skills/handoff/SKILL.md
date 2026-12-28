---
name: handoff
description: Prepare a concise task checkpoint for a fresh session without transferring credentials or thinking.
disable-model-invocation: true
---

# handoff

Arguments: $ARGUMENTS

Read AGENTS.md and docs/project-management.md. Read docs/agent-workflow.md when present; if unavailable, report the prerequisite and do not treat this as rollout approval. By default this command is read-only and can report missing evidence. The only optional write is the explicitly requested --save mode described below; do not change GitHub or refs, run tests, delegate or change settings.

Use the actual issue/package, PR, branch/worktree, HEAD/base and dirty state, current evidence and visible task context. Preserve verified acceptance, decisions, changed paths, current review/CI findings, uncommitted work, pending dependencies, approval boundaries and exact next action. Say unknown when a record is missing. Keep the result concise, link evidence instead of copying logs, and exclude credentials, private notes, personal data and hidden reasoning.

Return the checkpoint in the conversation by default. If the owner explicitly invokes `/handoff --save` and rollout is approved, optionally save exactly this non-sensitive summary to `.agent/HANDOFF.md` at the verified current repository/worktree root. First verify with existing read-only Git/file inspection that the path is ignored by Git and untracked, that neither the directory nor file is a symlink or outside the worktree, and that an existing note is for the same task; otherwise refuse the write and return the summary only. Do not overwrite an unrelated or ambiguous note. Create only the necessary local directory/file, never stage it, and report the saved path. If the necessary tools or permissions are unavailable, return the summary only. Do not publish, switch accounts, commit or stash here. In the next session verify current Git/PR state against the handoff before acting. If quota interruption prevented a handoff, recover from existing records and flag gaps. Do not repeat completed matching work or treat the handoff as permission to continue.
