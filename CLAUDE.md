@AGENTS.md

## Shared local worktree

Use the owner's current local worktree as the single execution location for the primary session and every delegated agent, as defined in [docs/agent-workflow.md](docs/agent-workflow.md). Do not create another worktree, clone or isolated agent checkout; never use worktree isolation for delegation. Verify the actual path, branch, HEAD and dirty state before work, preserve existing changes, serialize source writes and artifact-producing tests, and keep commands, diffs and results visible to the owner. If the client cannot keep an agent in this worktree, do not delegate to it; report the limitation. Branch changes and delivery actions still require the existing authorization.

## Delivery coordination

Before selecting or executing a delivery task, read [docs/project-management.md](docs/project-management.md) alongside AGENTS.md and the delivery protocol. This applies to /run-sprint as well as the companion skills. Do not execute a new workflow pilot or start new work under it until the owner has approved rollout and the applicable task and delivery actions; read-only discovery remains available. Existing authorized in-flight work keeps its acceptance and review plan. A manual skill is not permission to bypass approvals, and a new session or account must re-check current task state and authorization. Independent review and required CI remain mandatory under the project rules. Do not expose credentials or widen permissions.
