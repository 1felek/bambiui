---
name: issues
description: List open repository issues, show readiness and existing work, and let the owner choose a task.
disable-model-invocation: true
---

# Issues

Arguments: $ARGUMENTS

Read AGENTS.md, docs/project-management.md and the reviewed docs/agent-workflow.md. If any prerequisite is missing, report it; do not start implementation. Discovery and selection in this skill are read-only.

## List and select

Use the existing permitted GitHub MCP or authenticated GitHub CLI read operations for the current repository. Do not install, authenticate, change permissions or request additional access. List all open issues (not pull requests), following pagination; read current open PRs and relevant milestones. If access or pagination fails, explicitly mark the list incomplete. Do not fabricate issue numbers, dependencies, authorization or readiness.

With no arguments, list all open issues, grouped by active milestone, later milestones and unassigned backlog. Optionally accept a milestone or area filter; report the filter and counts. Sort within groups by actual release/dependency order and priority, with issue number as a stable tie-breaker. Mark absent priorities as unknown; never infer an active sprint or approval merely from a milestone or label.

For each issue show its number/link, concise title, milestone, existing priority, known dependency or related PR, and descriptive status: Ready, Needs authorization, In progress, Review, Blocked, or Unknown. Distinguish an umbrella issue from its work packages and do not mark it done because a package merged. Use a compact table; when large, split into groups without silently omitting issues. Read detailed issue/PR records for the strongest candidates and whenever list metadata is insufficient. Mark other unverified statuses Unknown rather than performing unnecessary deep scans. Recommend at most three candidates with brief evidence-based reasons, not as authorization. Do not recommend duplicate work, unresolved dependencies or out-of-scope tasks for immediate implementation.

Ask the owner to select by actual issue number (and package if applicable). Accept a normal text reply; do not require interactive UI or another tool. A number alone selects the issue for inspection, not implementation.

## Continue after selection

Refresh the chosen issue, relevant PRs, dependencies, acceptance, explicit authorization and local Git/worktree state before proposing the next action. If work is already in progress, identify the existing PR/worktree and propose resuming or reviewing it; do not start a competing implementation. If blocked, report the blocker and wait for a different selection or decision. If a package or acceptance is ambiguous, ask for clarification.

For an eligible task, summarize scope, acceptance, dependencies, existing work and the exact next command: `/implement-issue <number> [package]`. For an existing PR, propose `/review-pr <number>` or an authorized continuation of its existing worktree instead. The owner may explicitly authorize the selected bounded task in the same reply (for example, "Implement issue #123"). Only after rollout approval and all existing delivery preconditions are satisfied may the primary session continue with the implement-issue protocol; otherwise stop at the selection summary. If the client cannot invoke a skill from this workflow, ask the owner to use the explicit command. Do not treat a bare selection or skill invocation as approval.

Never write files, change refs, run tests, delegate, modify issues/PRs or settings, merge, publish or deploy during discovery or selection. All subsequent authorized execution follows the existing delivery protocol, including required CI and independent review. Do not proceed to a second issue automatically.
