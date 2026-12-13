# Working on Furby Play

## Pull requests

- Use a pull request for every change, including documentation and fixes. Start a short-lived branch from the latest `origin/main`. If the checkout contains other work, use a separate Git worktree.
- Keep each PR focused. Review the diff and stage only your changes. Never commit or push directly to `main`.
- Push the branch and open a PR against `main`. Summarise the change, checks run, any migrations and any checks that still need a physical Furby. Return the PR link and follow up on failing checks.
- Leave merging to the maintainer unless they explicitly ask you to merge.

## Verification and deployment

- Use Node.js 22.21 or later and `npm ci`. Install browsers with `npx playwright install --only-shell chromium webkit`. Run `npm run check` and `npm test` before requesting review.
- The Deploy workflow tests PRs. Merging into `main` starts the production deployment. Use GitHub Actions for releases. Do not run `npm run deploy` or apply remote D1 migrations from a workstation.
- Use local D1 for development. Make migrations compatible with the running Worker because production migrations run before publication.
- Keep credentials in GitHub's `production` environment and out of files, logs and PRs.
