# Review instructions

## What Important means here

- A bug that breaks the site or its build
- A change that breaks a rule in CLAUDE.md or .claude/rules/
- A bug a visitor can hit: wrong behaviour, wrong content, or broken
  accessibility

Naming, style and refactoring suggestions are Nit at most.

## Do not report

- Anything the CI checks already enforce
- Sample content in src/content/ and src/assets/, unless the change
  breaks its schema
- Cases the issue doesn't ask to handle, such as what a site's owner
  might put in their own files
- More validation or abstraction than the issue asks for: the simplest
  solution is the right one

## Evidence

A claim about behaviour needs a file:line citation in the source, not
an inference from a name.
