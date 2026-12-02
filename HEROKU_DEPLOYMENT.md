# Heroku Deployment

Two Heroku apps deploy automatically from this GitHub repository through
Heroku's GitHub integration (Deploy tab > GitHub > Automatic deploys). A push
or merge to the tracked branch is a deploy; there is no manual step.

| Heroku app            | Tracked branch | URL                                           |
| --------------------- | -------------- | --------------------------------------------- |
| `notsosupersmashbros` | `master`       | https://notsosupersmashbros.jonhammond.org/   |
| `stg-smash`           | `stg-smash`    | https://stg-smash-3e6b16e7c4bb.herokuapp.com/ |

`notsosupersmashbros` is the public game. Merging a pull request into `master`
releases it within about a minute.

`stg-smash-3e6b16e7c4bb` is only the hostname of the `stg-smash` app. Use the
app name `stg-smash` with the Heroku CLI.

## How a deploy runs

1. GitHub notifies Heroku of the push.
2. Heroku builds the tracked branch with the `heroku/nodejs` buildpack on the
   `heroku-24` stack. Node comes from `engines.node` in `package.json`.
3. Heroku starts the `web` process from the `Procfile` (`web: npm start`).
   The server binds to `process.env.PORT`.

Heroku does not use the `Dockerfile`. A push to `stg-smash` also runs
`.github/workflows/main.yml`, which builds the `test` stage and then pushes the
`prod` image to Docker Hub as `:latest`. That image is separate from both
Heroku apps.

## Before merging to `master`

`.github/workflows/test.yml` runs `npm ci`, `npm test` and
`npm audit --audit-level=high` on every pull request to `master`. Merge only
when it passes, because the merge goes live.

## Verify a deploy

```bash
heroku releases --app notsosupersmashbros
heroku releases --app stg-smash
heroku logs --tail --app notsosupersmashbros
```

Each release is listed as `Deploy <commit>`; compare the commit with
`git rev-parse --short origin/master` or `origin/stg-smash`.

## Roll back

```bash
heroku rollback --app notsosupersmashbros
```

This restores the previous release. The next push to the tracked branch deploys
again, so also revert the commit on that branch.

## Config vars

```bash
heroku config --app notsosupersmashbros
heroku config:set NAME=value --app notsosupersmashbros
```

## GitLab CI

`.gitlab-ci.yml` defines a `test` stage and a `deploy_production` job that
pushes `stg-smash` to Heroku with `dpl`. It only runs if the repository is
mirrored to a GitLab project with `HEROKU_API_KEY` and `HEROKU_APP_NAME` set as
CI/CD variables. The deploys described above do not depend on it.
