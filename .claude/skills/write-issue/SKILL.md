---
name: write-issue
description: Write a GitHub issue for this repository that coding agents will build and review. Use whenever drafting, creating or editing an issue.
---

# Writing an issue

An agent builds exactly what the issue says, and a reviewer checks the result against it. Vague or over-specified issues cause extra code, endless review rounds and arguments between the two. Write every issue this way.

## Shape

```markdown
**Depends on:** #N, #M   (or: nothing)

**Scope**
- One bullet per outcome.

**Done when:** one or two checks.
```

Add **Before starting (owner)** only for steps a person must do (secrets, settings, accounts). Add **Goal** only if the reason isn't obvious from the scope.

## Rules

1. **Describe the outcome, not the mechanism.** Say what must be true ("changing `accent` updates the colours in dev and build"), not how to do it ("make `npm run generate:accent` write the file"). A prescribed mechanism clashes with a better design the agent or reviewer finds.
2. **Make the decisions in the issue.** Any trade-off you can foresee (supported versions, defaults, what's kept or dropped, licences) is decided in the text. An open decision makes the agent stop and ask, or worse, decide.
3. **"Done when" must be checkable on the issue's own pull request.** It can't depend on later issues. If a check can only happen after merging (a workflow, a GitHub setting), say "After it's merged, … The owner checks that."
4. **Name only what the issue needs.** No "for safety" validation, no extra options, no future-proofing. The simplest thing that meets "Done when" is the goal.
5. **No "Out of scope" section.** Leave out what isn't asked; listing exclusions invites arguments about them.
6. **One unit of work.** If it has two independent outcomes, split it into two issues.
7. **Mention files and settings only to locate the work,** never to dictate the code.
8. **Dependencies are real.** List an issue under "Depends on" only if this one can't be built or checked before it, and link it as "blocked by" on GitHub too.

## Before posting

Read the issue as the agent will: could it meet every "Done when" with less code than you imagine? Is there any choice left that it would have to make on its own? Fix the text until the answers are yes and no.
