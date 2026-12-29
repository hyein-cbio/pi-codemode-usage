# Development

## Set up a source checkout

Use Node.js 22.19.0 or newer. These commands require the repository checkout; scripts and tests are not included in the installable package.

```bash
git clone https://github.com/hyein-cbio/pi-codemode-usage.git
cd pi-codemode-usage
npm ci
npm run check
npm run replay
npm pack --dry-run --ignore-scripts
```

- `npm run check`: TypeScript checks against the locked Pi 1.11.0 plus all tests, including the model-free SDK/worker integration test in `test/runtime.test.ts`.
- `npm run replay`: record two synthetic calls without a model, verify the metadata does not contain script source, and print a summary. It creates a temporary SQLite database and prints its path.
- CI repeats these checks on Node 22.19.0 and the latest Node 24/26 patches. Node 22.19.0 represents major 22: a separate latest-22 job is omitted to avoid duplicate coverage, not because later patches are proven equivalent.
- The lockfile uses Node 26 declarations. The Node 22.19.0 job then installs `@types/node@22.20.5` with `--no-save --ignore-scripts` so unrelated dependencies still follow the existing lockfile. It verifies the installed type version and unchanged locked Pi version, then repeats `npm run check`. This separate declaration check prevents newer API usage from being accepted solely by Node 26 types. The exact-minimum runtime tests remain necessary because even major-22 declarations may include later additions. Run `npm ci` after reproducing that alternate-types check locally to restore the locked declarations.
- Runtime parity tests cover both tracked tools and all outcomes, duplicate/nested event suppression, SQLite failure recovery, UI/headless command scopes, and exact CLI summary output. CLI subprocesses use `process.execPath` so they run on the same Node version as the parent test.

Runtime imports use Node's standard library only. Pi is a development dependency for types and the local CLI, and a `*` peer dependency because the host provides it at runtime. Do not bundle a second Pi installation.

## Pi compatibility

The minimum supported host is Pi **1.3.0**. The latest verified development version is **1.11.0**, pinned by `package-lock.json`. [CI #36](https://github.com/hyein-cbio/pi-codemode-usage/actions/runs/51919984443) passed at `5d6eb38` on Ubuntu with Node 22.19.0, 24 and 26. Each job ran type checks, tests, replay and a packaging dry run.

To run only the worker compatibility regression:

```bash
node --disable-warning=ExperimentalWarning --experimental-strip-types --test test/runtime.test.ts
```

The SDK test feeds scripted assistant responses into real `codemode` sessions. It holds both QuickJS workers in one session and queues calls from another. The test checks the following behavior.

- `writeMs` matches the scripted 10 ms input interval even while the call waits for a worker.
- `executeMs` equals the outer event's `durationMs`, including queue wait and nested execution. The test verifies parent IDs and the separate sum in `nestedExecuteMs` to guard against double counting.
- A call that times out in the queue records `error` with a duration and no nested calls. A separate script exception is followed by a successful call.
- Each outer call produces one row in its session's SQLite database and one custom session entry.

CI #36 exercised real workers for `codemode` only. It did not exercise a live model, interactive Pi installation or reload, macOS, Windows, or other Pi versions. See the earlier [Pi 1.4](pi-1.4-compatibility.md) and [Pi 1.5](pi-1.5-compatibility.md) reviews.

### Additional regression checks after CI #36

- The locked Pi test also aborts a queued call before releasing either worker. It checks for an error with a duration and no nested calls.
- On Node 24, CI installs `pi-opencode-mode@0.2.6` with `npm install --no-save --ignore-scripts` and runs `TEST_CODEMODE_O=1 node --experimental-strip-types --test test/compatibility.test.ts test/runtime.test.ts`. This verifies real `codemode_o` execution and recording, not worker queue semantics for that provider.
- On Node 26, CI installs `@earendil-works/pi-coding-agent@1.3.0` with the same flags and runs `TEST_PI_VERSION=1.3.0 npm run check`. This includes a real native script and SQLite round trip but skips the worker queue test introduced for Pi 1.4. This is a compatibility floor, not a recommendation to downgrade.

Local verification on macOS with Node 26.15.1 passed for locked Pi 1.11.0, the optional provider on Pi 1.11.0, and the minimum Pi 1.3.0 subset. These were scripted SDK sessions, not live model or interactive tests.

Start each variant from `npm ci` and run it again to restore locked dependencies. When the locked Pi version changes, review compatibility and update the two READMEs and this page together; `test/compatibility.test.ts` checks the versions.

## Run Pi locally

```bash
npm run dev
```

This runs `pi --tools +codemode`. After you trust the project, Pi reads `.pi/settings.json`:

```json
{
  "packages": [".."],
  "defaultTools": ["+codemode"]
}
```

The `..` package path is relative to `.pi/settings.json`, so it points at the repository root.

To load just this extension for one invocation, without trusting project resources:

```bash
pi -e ./extensions/codemode-usage.ts --tools +codemode --no-approve
```

Do not add `-e` on top of trusted package loading: that can load the extension twice and duplicate records.

To save a project-local package declaration, use `pi install . -l`. Pi does not install dependencies for local packages; run `npm ci` yourself in the checkout.

## CLI reports

Run from the repository root:

```bash
npm run report
npm run report -- --session <session-id>
npm run report -- --file /path/to/<session-id>.sqlite
npm run report -- --dir /path/to/usage-directory
```

Reports use the same directory settings as the extension. See [storage](storage.md) for environment variables, schema, and direct SQL queries.

## Contributing

Open an issue for a proposal or send a pull request with a focused change. Add tests for changed behavior, run `npm run check` and `npm run replay`, and keep English/Korean quick-start documentation consistent. Do not attach real databases, session logs, credentials, or private paths.

Report vulnerabilities privately as described in [SECURITY.md](../SECURITY.md).

## Release 0.1.0

The package manifest, lockfile, Git tag `v0.1.0`, and GitHub release identify the same release version. Historical commits are retained; the release tag includes all changes up to its target commit.

The tag was realigned for the public release from a pre-rename development snapshot. If you cached that earlier tag, remove and reinstall the package; simply reloading an old checkout will not replace it.

Before releasing, require CI to pass, inspect `npm pack --dry-run --ignore-scripts`, and check for credentials and local databases. GitHub releases do not publish to npm automatically.
