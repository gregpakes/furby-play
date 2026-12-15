# Working on Furby Play

## Start from main

- Use a pull request for every change, including fixes and documentation. Never commit or push directly to `main`.
- Run `git fetch origin main` and start a short-lived branch from `origin/main`. If the checkout contains other work, use a separate worktree. For example, a bath fix could start with `git worktree add --no-track -b codex/bath-fix ../Furby-bath-fix origin/main`.
- Keep unrelated edits intact. Review the diff and stage only the files or hunks that belong to the task.

## Keep What’s new current

- When a PR adds a feature, changes how people play or fixes a problem players are likely to notice, add a new `whats-new/YYYY-MM-DD-HHMM-short-slug.html` file in the same PR. Use UTC and a unique descriptive slug. Skip internal changes, tests and documentation-only edits.
- Follow the [entry example](README.md#whats-new-entries). In a sentence or two, tell players what changed and where to try it. Use the labels they see in the app.
- Run `npm run build:news` to preview. The build sorts entries, groups them by day and generates `public/whats-new.js`. Leave the archive files and generated module alone.

## Verify and open the PR

- Use Node.js 22.21 or later. In a fresh checkout, run `npm ci` and `npx playwright install --only-shell chromium webkit`.
- Run `npm run check` for the Wrangler dry run and `npm test` for the Node and Playwright suites. Use local D1 for development. The browser tests simulate Bluetooth, so report any behaviour that still needs checking on a physical Furby.
- Push the branch and open a focused PR against `main`. Include the change, verification results, any migrations and any remaining hardware checks. Share the PR link.
- Monitor [PR checks](.github/workflows/checks.yml) through completion. Investigate failures, push fixes to the same branch and verify the new run. Leave the merge to the maintainer unless they explicitly ask you to merge.

## Verify the release after merge

- When the maintainer reports a merge, get the merge commit with `gh pr view <number> --json mergeCommit --jq .mergeCommit.oid` using the merged PR number.
- GitHub Actions runs PR checks only. Cloudflare Workers Builds automatically deploys `main`. In **Workers & Pages → furby-play → Deployments**, match the build to the merge commit and wait for the build to finish. Confirm the resulting version is serving production traffic.
- Check [furby-play.com](https://furby-play.com/) and verify the changed behaviour where possible. Report what went live, what you tested and any remaining uncertainty.
- If a build fails, inspect the Cloudflare logs and report the cause. Use a PR for fixes or a code revert. Applied D1 migrations remain in place.

## Production safeguards

- Keep deployment credentials in Cloudflare and out of GitHub Actions, files, logs and PRs.
- Do not add a GitHub deployment job, run `npm run deploy` from a workstation or apply remote D1 migrations manually.
- Cloudflare applies pending migrations to `SAVES` before publishing the Worker and assets. Keep schema changes compatible with the running version. See [production setup](README.md#production-setup) for the exact commands.
