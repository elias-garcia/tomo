---
paths:
  - ".github/workflows/**"
---

# GitHub Actions workflows

- **A job that needs a secret is skipped when the secret isn't set,** as in a fresh fork or a Dependabot pull request, so CI still passes. A job's `if` can't read secrets, so a small gate job reads them and hands the job an output.
- **The gate job runs no code from the repository and has no permissions it doesn't use:** naming a secret anywhere in a job hands its value to that job's runner. It has no environment, so it sees only repository secrets.
