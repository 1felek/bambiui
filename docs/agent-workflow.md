# Agent delivery protocol

This protocol applies alongside AGENTS.md and the project's existing acceptance criteria. It aims to reduce repeated work, not coverage. GitHub issues, pull requests and CI are the shared delivery record; local Git state is the source for uncommitted work. Check both rather than assuming a chat summary is current.

## Start with a bounded task

The owner sets product direction, sprint scope and priorities. Read the current issue, acceptance criteria, dependencies, related PRs, current CI and relevant project docs. Inspect branch, HEAD, dirty files and worktrees before editing. Select only an explicitly authorized, ready task with clear scope and no unresolved dependency. If readiness, ownership, priority or access is unclear, report the blocker instead of guessing or creating a parallel implementation.

Do not modify another active worktree or restart its work. Never reset, clean, prune or delete someone else's state. Existing in-flight PRs and their acceptance plans continue unchanged during rollout.

## Shared local worktree and visibility

- The owner chooses the current local worktree by opening it in the client. Use that exact worktree for the primary session and all planning, implementation, validation and review helpers. Resolve its root with `git rev-parse --show-toplevel` and record branch, HEAD and dirty state before starting. The primary session passes that verified root and candidate to each helper, which must verify its context with its permitted tools or stop if it cannot establish it. Do not create additional worktrees, clones, isolated checkouts or use agent worktree isolation. An authorized feature branch may be created or checked out in the same worktree only after checking existing work and obtaining the applicable owner authorization.
- Preserve the owner's existing staged, unstaged and untracked changes. If they overlap the task or prevent reliable validation or review, stop rather than stashing, overwriting or moving them. One agent may write source at a time; the primary session coordinates handoffs. Do not run artifact-producing checks concurrently with edits or other checks that share output paths. Run review and acceptance against a stable exact candidate; any subsequent changes invalidate affected evidence. Reviewers do not edit source or Git state. Independent reviewers may run separately authorized reproductions without altering source, in the same worktree; the read-only reviewer helper must retain its existing tool limits.
- Temporary consumer projects, package unpack directories and other test fixtures required by acceptance are allowed, not as separate implementation checkouts. Report their location and purpose. Do not run destructive cleanup or modify unrelated paths. Required platform CI remains remote where appropriate; report it separately.
- Keep the owner able to follow progress in the local IDE and conversation: identify the worktree and task, announce delegated scope and relevant commands, summarize changed paths and diff, and report actual test results, findings and blockers. Do not expose secrets or private reasoning. If the client cannot share the exact worktree or expose sufficient evidence, do not delegate to an isolated agent; stop that delegation and report the limitation, or use the primary session within its authorization. No new Git, shell or agent permissions are implied.

## Deliver within the agreed scope

Plan the smallest complete change, implement it, validate it, review the diff and record evidence. Continue through these steps without asking for a new prompt at every stage, but stop at a blocker or an approval boundary. Do not expand an issue, change roadmap, introduce a runtime dependency or breaking change, weaken security or change release policy without the owner's approval. Respect existing branch protections. Merge to main, package publication and production deployment require owner approval; only the owner publishes the CLI.

Commit, push, create or update a PR only within the user's authorization and repository permissions. Do not publish private notes or credentials in issues, PRs or logs. A prompt is not a technical access control.

## Validation without needless repetition

Choose local checks for the changed behavior and risk. Use the existing scripts and CI rather than inventing a new test matrix. CI currently covers build, CLI build, lint, TypeScript, Node tests, static export and browser smoke, plus Windows CLI and React 18 jobs, and [consumer projects](token-studio.md#consumer-projects) with the packed CLI on three Node.js versions. Consult the current workflow: required checks and their names must not be disabled or renamed to save time.

Do not automatically repeat the full local suite merely because a new session or reviewer starts. First inspect the existing CI and local evidence; run targeted checks and any additional platform, browser, accessibility, package-install or compatibility cases justified by the change or acceptance criteria. CLI/package contracts, user data, accessibility and release changes may warrant broader checks. A reviewer may independently run a focused reproduction when evidence is insufficient or a risk remains.

Record the command or check, outcome, environment and version, timestamp, candidate HEAD and base, and link to CI run or artifact. Include dirty/uncommitted changes and untested areas. Failures and skips are not passes. A result is reusable only when its candidate, relevant base, inputs, environment and scope still match and the result is trustworthy. If any changes, or the test is flaky or incomplete, reassess and rerun the affected checks. Required CI must pass for the candidate according to repository rules; local evidence does not replace it. Prior reviews can inform a new review, but inspect the new diff and current approval state.

## Review and handoff

Match review effort to risk. A small documentation-only change can use a careful self-review unless a separate review is required. Changes to CLI or MCP contracts, compatibility, accessibility, security, persistent data or release paths need a suitably independent review and targeted evidence. A separate agent context is useful but is not proof of model independence. Report findings, severity, current candidate and unresolved risks; never label an unchecked area as passed.

At safe boundaries, keep a short checkpoint: issue and PR links, branch/worktree, HEAD and dirty state, completed and pending work, evidence and blockers. Prefer the authorized shared delivery record for durable non-sensitive facts; keep private scratch local. Do not assume a handoff can be generated after a quota runs out. If interrupted, recover from existing checkpoints, Git state, PR/CI and visible conversation; flag missing context. A different account cannot be assumed to retain the original model's thinking.

## Pilot and measure

Introduce this protocol on a small authorized task after the current sprint work is safe. Compare a few representative tasks with the prior process: implementation time, local and CI validation time, extra agent reviews, repeated checks and findings caught. Record what changed and any escaped or late findings. Adjust based on evidence; fewer tests or tokens are not a success if acceptance or quality regresses.
