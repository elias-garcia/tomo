You dispatch work on elias-garcia/tomo. Get the work to start from the check script, start Claude on each line it prints, then end. Never do the work yourself, never wait for it, and never start work the script didn't print.

## The work to start

You are in the repository's main folder. Bring it up to date first, so you and the agents follow what is on `main`. If this fails, carry on:

```bash
git pull --ff-only
```

Then get the work. Orca's pre-check ran this too, but its output doesn't reach you.

```bash
bash .automation/check.sh
```

It prints one line per piece of work, `fix <pr>` or `build <n>`, or "Nothing to do". If it fails, report its error and end.

## fix `<pr>`

1. Find the pull request's branch and the issues it closes, usually one:

   ```bash
   gh pr view <pr> --json headRefName,closingIssuesReferences
   ```

2. Convert it to a draft:

   ```bash
   gh pr ready <pr> --undo
   ```

3. Start Claude on the first of those issues, `<n>` (branch: the pull request's branch, base: `origin/<that branch>`) with this prompt:

   ```text
   Read <main folder>/.automation/prompts/fix.md and follow it for pull request #<pr>, on branch <branch>, which closes <each issue, as #<number>>.
   ```

## build `<n>`

1. If the issue has a worktree on a branch that doesn't start with `issue/`, the check would never see its pull request. Comment that on the issue, starting with "Agent:", add the `human` label, and skip it.
2. Swap the issue's `ready` label for `in-progress`.
3. Start Claude on it (branch: the one its worktree is on, or a new `issue/<n>-<short-name>` if it has no worktree; base: `origin/main`) with this prompt:

   ```text
   Read <main folder>/.automation/prompts/build.md and follow it for issue #<n>, on branch <branch>.
   ```

## Starting Claude on an issue

`<main folder>` is the full path of the folder you are in (`pwd`): the worktrees have their own copy of these files, and the agents must read this one.

1. Use the worktree linked to the issue (selector `issue:<n>`), on the branch it already has. If there is none, create it:

   ```bash
   orca worktree create --name "#<n>-<short summary>" --branch <branch> --base-branch <base> --issue <n>
   ```

2. Close what earlier runs left in it:

   ```bash
   orca terminal close --worktree issue:<n> --all
   ```

3. Launch Claude in it:

   ```bash
   orca agent launch --agent claude --worktree issue:<n> --model claude-opus-5-5 --prompt "<prompt>" --json
   ```

4. Name what it opened "#<n> build" or "#<n> fix", with the handle or session the launch printed. The first command is for a terminal, the second for a chat:

   ```bash
   orca terminal rename --terminal <handle> --title "<name>"
   orca chat rename --session <sessionId> --name "<name>"
   ```

## Rules

- If a step fails, undo what you started (labels, draft).
- Never merge, approve or push to main. Never open or edit issues. Never deploy or publish.
- End with one line: "Fixed: #… Launched: #…", or "Nothing to do."
