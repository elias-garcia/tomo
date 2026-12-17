# Contributing

Thanks for helping with Tomo.

## Issues first

Open an issue first, with the bug report or feature request form, so the change can be agreed before any work on it. Once the maintainer agrees it, the maintainer may build it, so you don't have to write the code.

## Making the change yourself

If you want to make the change, say so on the issue. Then open a pull request from your fork that links the issue: in the template, replace `NUMBER` in `Closes #NUMBER` with the issue's number.

The theme is in `packages/astro-tomo/` and the sample site in `starter/`. [README's Working on the theme section](README.md#working-on-the-theme) says how to work on them and which checks to run before pushing.

## Checks and review

On a pull request from a fork, CI runs once the maintainer approves it. The maintainer reviews the change by hand: the automated review in `.github/workflows/review.yml` needs this repository's secrets, which a pull request from a fork can't read.

<!-- Merge state probe: this branch is a test and is never merged. -->
<!-- Second probe commit. -->
