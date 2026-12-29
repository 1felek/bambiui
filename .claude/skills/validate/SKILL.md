---
name: validate
description: Plan and run authorized candidate-specific local checks without replacing required CI.
disable-model-invocation: true
---

# validate

Arguments: $ARGUMENTS

Read AGENTS.md and docs/project-management.md. Read docs/agent-workflow.md when present and verify it is the reviewed protocol from #148 or an approved successor. If it is missing or rollout has not been approved, do not execute work; report the prerequisite. Existing issue-specific acceptance, independent review and CI always take precedence over convenience. Do not widen permissions or scope.

Require a task/PR and candidate or identify them unambiguously from the current authorized worktree. Inspect head/base, dirty files, acceptance and existing evidence. If scope, worktree or authorization to run checks is unclear, stop. Follow the shared-worktree and visibility rules: use the owner's verified current root, never create another checkout, and serialize artifact-producing checks with edits and conflicting checks. Never change another worktree or install packages, change dependencies or run release/publish/deploy commands without explicit authorization.

Use the actual package scripts and .github/workflows/ci.yml. Select checks for the change and issue-specific requirements: pnpm build, pnpm build:cli, pnpm lint, pnpm exec tsc --noEmit --incremental false, pnpm test, pnpm test:static and pnpm test:browser as applicable (build and CLI prerequisites first). Windows CLI and React 18 are distinct CI jobs; do not claim those environments were tested locally unless they were. For CLI/consumer, accessibility, compatibility, data, security and release work follow the specific acceptance plan; do not narrow mandatory coverage. Do not replace any required CI or independent review. A test failure is not permission to edit code or tests in this command.

Reuse evidence only if candidate, relevant base, inputs, environment and scope match; rerun affected checks if changed, flaky or insufficient. Record actual command, outcome, environment, time, head/base, dirty state, links and all failures/skips/gaps. No GitHub or Git ref changes. Return the evidence and any blocking checks; distinguish local from remote and unknown.
