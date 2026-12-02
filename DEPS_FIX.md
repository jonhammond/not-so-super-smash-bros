# DEPS_FIX — Dependabot remediation plan

> **Status:** Phases 1–4 executed 2026-12-01 on local branch `deps-fix` (not pushed); Verification passed locally. Phase 5 config files (`.github/dependabot.yml`, `.github/workflows/test.yml`) are added on the same branch. Still pending: enabling Dependabot security updates (repo setting) and Phase 6; the repo-setting change, the push/PR and the push to `stg-smash` each need explicit confirmation.

## Context

Dependabot reports **103 open alerts** on `master` (`package-lock.json`, npm), reviewed 2026-12-01:

| Severity | Runtime | Development | Total |
| -------- | ------- | ----------- | ----- |
| Critical | 3       | 4           | 7     |
| High     | 19      | 30          | 49    |
| Medium   | 13      | 25          | 38    |
| Low      | 7       | 2           | 9     |
| **Total**| **42**  | **61**      | **103** |

Root cause: `master` still pins the 2015-era stack (express 4.13, socket.io 1.x, morgan 1.6, gulp 3, browser-sync 2.9). Every alert traces to 14 direct dependencies; none need a targeted patch — they need removal or a major upgrade.

Findings that shape the plan:

- **Production does not run `master`.** `.github/workflows/main.yml` builds/pushes the Docker image on push to `stg-smash`; the `Dockerfile` exists only on that branch. `origin/stg-smash` is 34 commits ahead of `master` and already migrated to express 5.1 / socket.io 4.8.1 / ESM / gulp 5. Its lockfile (Nov 2025) still matches ~80 current advisories (engine.io, body-parser 2.2.0, morgan 1.10.1, path-to-regexp 8, proxy-addr, qs, plus karma/puppeteer/browser-sync/gulp-connect trees).
- **Half the direct runtime deps are unused.** `swig`, `debug`, `phaser` (client uses vendored `src/client/js/phaser.min.js`), `serve-favicon` are never used; `body-parser`/`cookie-parser` are mounted but no route reads a body or cookie; `src/server/routes/index.js` is never mounted.
- **Dev tooling is dead weight.** `gulp build` output (`dist/`) is not used by `npm start` or the Dockerfile; gulp 3 cannot run on current Node; the only test is `expect(true)` under karma (deprecated) + puppeteer.
- Four alerted packages have **no patched version** (`swig`, `parsejson`, `parseuri`, `lodash.template`) — removal from the tree is the only fix.
- Dependabot security updates are disabled and there is no `.github/dependabot.yml`.

Decisions (confirmed): **merge `stg-smash` into `master` first**, and **prune dev tooling to Node built-ins**.

Intended outcome: 0 open Dependabot alerts, `npm audit` clean, runtime tree reduced to 3 direct deps, production patched, recurrence guarded by Dependabot + CI audit gate.

## Alert → fix mapping

| Direct dep (root of alerts) | Alerted packages it pulls in | Action |
| --- | --- | --- |
| `swig` (runtime) | swig (no patch), uglify-js, minimist (critical) | Remove — unused |
| `socket.io` 1.x (runtime) | socket.io, socket.io-parser (critical), engine.io, ws, parsejson, parseuri, debug, ms, negotiator, cookie | `^4.8.4` |
| `express` 4.13 (runtime) | express, path-to-regexp, qs, send, serve-static, fresh, mime, negotiator, cookie, debug, ms | `^5.3.0` |
| `morgan` 1.6 (runtime) | morgan (critical code injection), on-headers, debug | `^1.12.1` |
| `body-parser` (runtime) | body-parser, qs, debug | Remove — no route reads a body |
| `cookie-parser` (runtime) | cookie | Remove — no route reads cookies |
| `debug`, `serve-favicon`, `phaser` (runtime) | debug, ms, fresh | Remove — unused |
| `gulp-connect` (dev) | websocket-driver (critical ×2), connect, express 3, multiparty, basic-auth-connect, base64-url, compression, body-parser, morgan | Remove |
| `browser-sync` (dev) | axios (22 alerts), follow-redirects, immutable, eazy-logger, object-path, underscore (critical), lodash (critical), lodash.merge, decode-uri-component, yargs-parser, socket.io | Remove |
| `gulp`, `gulp-clean`, `gulp-jshint`, `gulp-nodemon`, `gulp-uglify`, `gulp-minify-css`, `gulp-concat`, `jshint-stylish`, `run-sequence` (dev) | lodash, lodash.template (no patch), minimatch, brace-expansion, braces, picomatch, minimist, uglify-js | Remove |

## Phase 1 — Unify branches

1. `git switch -c deps-fix master`
2. `git merge origin/stg-smash` — only `README.md` conflicts. Resolve: keep master's CI badge and `notsosupersmashbros.jonhammond.org` link; take stg-smash's "Running with Docker" section. `.serena/` stays (master-only).

## Phase 2 — Runtime dependencies

`package.json` target state:

```json
{
  "name": "not-so-super-smash-bros",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24" },
  "scripts": {
    "start": "node ./src/server/app.js",
    "dev": "node --watch --inspect=127.0.0.1:9229 ./src/server/app.js",
    "test": "node --test"
  },
  "dependencies": {
    "express": "^5.3.0",
    "morgan": "^1.12.1",
    "socket.io": "^4.8.4"
  },
  "devDependencies": {
    "socket.io-client": "^4.8.4"
  }
}
```

`src/server/app.js` (stg-smash ESM version is the base):

- Drop `cookie-parser` / `body-parser` imports and the `express.json()`, `bodyParser.urlencoded()`, `cookieParser()` middleware lines.
- Add `export { io }` alongside `export default server` (needed for clean test teardown).
- No socket API changes needed: `new Server(server)`, `io.sockets.in(room).emit`, `socket.join` are already v4-compatible.

Client (`src/client/layout.html`, `src/client/controller.html`):

- Replace `//cdn.socket.io/4.8.1/socket.io.min.js` (and the commented-out 1.2.0 tag) with `<script src="/socket.io/socket.io.js"></script>` — served by the server, so client and server versions can never drift again.

## Phase 3 — Prune dev tooling

Delete (needs explicit confirmation at execution time, per repo safety rule):

- `gulpfile.js`, `karma.conf.js`, `spec/support/jasmine.json`, `src/spec/test.js`
- `src/server/routes/index.js` (never mounted; `res.render` with no view engine)

Add `test/smoke.test.js` (`node:test` + `socket.io-client`):

- Set `PORT=0`, dynamic-import `src/server/app.js`, read `server.address().port`.
- `GET /`, `GET /controller`, `GET /socket.io/socket.io.js` → 200.
- Socket round-trip: view emits `create-game` → `success-create`; controller emits `new-player` → `success-join` (0) and view gets `player-joined` (1); controller emits `game-update` → view receives it.
- Teardown: disconnect clients, `io.close()`.

Update references to removed tooling:

- `Dockerfile`: bump `NODE_VERSION` to current 24.x LTS patch; `EXPOSE 3000 9229` (drop 5000).
- `compose.yaml`: drop `5001:5000` mapping.
- `.gitlab-ci.yml`: remove chromium/xvfb/`gulp-cli` setup and the `gulp` stage; `test_job` runs `npm ci && npm test`.
- `README.md`, `README.Docker.md`, `HEROKU_DEPLOYMENT.md`, `.github/copilot-instructions.md`: replace `gulp` instructions with `npm run dev` / `npm start` / `npm test`.

Fallback: if `node --watch` does not fire on the compose bind mount, add `nodemon@^3.1` as a single devDependency and use `nodemon -L`; re-run `npm audit`.

## Phase 4 — Regenerate lockfile

1. Remove `package-lock.json` and `node_modules/`, then `npm install` (fresh resolution, lockfile v3).
2. `npm audit` must report 0 vulnerabilities. Any straggler in a transitive range → pin via `overrides` in `package.json`, not by loosening direct ranges.

## Phase 5 — Prevent recurrence

- Add `.github/dependabot.yml`: ecosystems `npm`, `docker`, `github-actions`; weekly; grouped minor/patch updates.
- Enable Dependabot security updates on the repo (`gh api -X PUT repos/jonhammond/not-so-super-smash-bros/automated-security-fixes`) — repo-setting change, confirm first.
- Add `.github/workflows/test.yml` on PRs to `master`: `npm ci`, `npm test`, `npm audit --audit-level=high`.

## Phase 6 — Ship

1. PR `deps-fix` → `master`. Alerts auto-close once the default-branch lockfile no longer contains the vulnerable versions.
2. Merge `master` → `stg-smash` and push — this triggers the Docker build/push workflow (production deploy); confirm before pushing.

## Verification

- `npm audit` → `found 0 vulnerabilities`; `npm ls --all` shows only express / morgan / socket.io (+ socket.io-client dev) trees.
- `npm test` → smoke test green.
- `docker build --target test .` and `docker build --target prod .` succeed.
- Manual: `npm start`, open `http://localhost:3000` (view) → HOST GAME; open `/controller` with a mobile UA in a second tab → join with the room number → start match → inputs move the character.
- After merge to `master`:
  `gh api --paginate 'repos/jonhammond/not-so-super-smash-bros/dependabot/alerts?state=open&per_page=100' --jq 'length'` → `0`.

## Out of scope (not tracked by Dependabot)

- CDN-loaded client libraries: jQuery 2.1.4, Bootstrap 3.3.5 (both have known XSS advisories), and the vendored Phaser 2.4.8 build. Recommend a follow-up to bump or vendor these.
- `controller.html` loads Phaser twice (jsDelivr + local).
- 50+ stale remote feature branches.
