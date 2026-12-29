---
name: review-pr
description: Review one pull request against its approved scope without modifying it.
disable-model-invocation: true
---

# review-pr

Arguments: $ARGUMENTS

Read AGENTS.md and docs/project-management.md. Read docs/agent-workflow.md when present; if unavailable, report the prerequisite and do not treat this as rollout approval. This command is read-only and can report missing evidence; do not write files, change GitHub or refs, run tests, delegate or change settings.

Require a PR number. Obtain current PR diff, head/base, linked issue/package, acceptance, CI and review history via existing permitted read access. Use local sources only in the owner's verified current worktree under the shared-worktree and visibility rules. Never create another checkout or switch or modify worktrees. If the diff or relevant context is missing, report exactly what is unavailable. Use the current candidate, not a previous summary. Identify whether you wrote any of the changes; if so, this is self-review and independent review remains pending.

Review changed behavior, compatibility, accessibility, security, licensing, test adequacy and scope as applicable. Check actual required CI and issue-specific gates (including React 18 where required); a green badge alone is insufficient. A reviewer helper can be used in a separately authorized review workflow, but this command does not delegate. Do not run tests in this read-only mode; specify exact additional reproductions needed when evidence is insufficient. Record findings with severity, file/line, impact and reproduction/evidence. Return candidate SHA/base, author independence, findings, unresolved gaps and verdict: recommend acceptance, request changes, or insufficient evidence. Do not submit an approval, resolve threads, or merge.
